// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/math/Math.sol";
import "./CardRegistryV3.sol";

/// @notice Immutable 95/3/2 clearing. Every beneficiary withdraws independently.
contract CardMarketplaceV3 is AccessControl, ReentrancyGuard, Pausable {
    uint256 public constant VERSION = 3;
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    uint256 public constant PLATFORM_BPS = 300;
    uint256 public constant CUSTODIAN_BPS = 200;
    struct Listing { address seller; uint256 price; }
    CardRegistryV3 public immutable registry;
    address public immutable treasury;
    mapping(uint256 => Listing) public listings;
    mapping(address => uint256) public proceeds;
    uint256 public totalProceeds;
    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event Cancelled(uint256 indexed tokenId);
    event Purchased(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price, address custodian, bytes32 marketKey, uint256 sellerAmount, uint256 platformAmount, uint256 custodianAmount);
    event ProceedsWithdrawn(address indexed beneficiary, address indexed recipient, uint256 amount);
    constructor(address registryAddress, address platformTreasury) {
        require(registryAddress.code.length > 0 && platformTreasury != address(0), "Invalid configuration");
        registry = CardRegistryV3(registryAddress); require(registry.VERSION() == 3, "Wrong version");
        treasury = platformTreasury; _grantRole(DEFAULT_ADMIN_ROLE, msg.sender); _grantRole(ADMIN_ROLE, msg.sender);
    }
    function split(uint256 price) public pure returns (uint256 seller, uint256 platform, uint256 custodian) {
        platform = Math.mulDiv(price, PLATFORM_BPS, 10000);
        custodian = Math.mulDiv(price, CUSTODIAN_BPS, 10000);
        seller = price - platform - custodian;
    }
    function list(uint256 id, uint256 price) external whenNotPaused {
        (,uint256 bond,) = registry.saleTerms(id);
        require(price > 0 && price <= bond, "Price exceeds bond or zero");
        require(listings[id].seller == address(0), "Already listed");
        registry.lockForSale(id, msg.sender); listings[id] = Listing(msg.sender, price);
        emit Listed(id, msg.sender, price);
    }
    function cancel(uint256 id) external {
        require(listings[id].seller == msg.sender, "Seller only"); delete listings[id];
        registry.unlockSale(id); emit Cancelled(id);
    }
    function buy(uint256 id, uint256 expectedPrice) external payable nonReentrant whenNotPaused {
        Listing memory offer = listings[id];
        require(offer.seller != address(0) && offer.seller != msg.sender, "Invalid buyer or listing");
        require(offer.price == expectedPrice && msg.value == offer.price, "Price changed or incorrect payment");
        (address custodian,,bytes32 marketKey) = registry.saleTerms(id);
        (uint256 sellerAmount, uint256 platformAmount, uint256 custodianAmount) = split(msg.value);
        delete listings[id]; proceeds[offer.seller] += sellerAmount; proceeds[treasury] += platformAmount; proceeds[custodian] += custodianAmount; totalProceeds += msg.value;
        registry.settleSale(id, offer.seller, msg.sender);
        emit Purchased(id, offer.seller, msg.sender, msg.value, custodian, marketKey, sellerAmount, platformAmount, custodianAmount);
    }
    function withdrawProceeds(address payable recipient) external nonReentrant {
        uint256 amount = proceeds[msg.sender]; require(recipient != address(0) && amount > 0, "No proceeds or invalid recipient");
        proceeds[msg.sender] = 0; totalProceeds -= amount;
        (bool ok,) = recipient.call{value: amount}(""); require(ok, "Transfer failed");
        emit ProceedsWithdrawn(msg.sender, recipient, amount);
    }
    function setPaused(bool value) external onlyRole(ADMIN_ROLE) { if (value) _pause(); else _unpause(); }
}
