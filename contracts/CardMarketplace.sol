// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "./CardRegistry.sol";

/// @notice Fixed-price test-ETH settlement. No fees, auctions or external price feeds.
contract CardMarketplace is Ownable, ReentrancyGuard, Pausable {
    struct Listing { address seller; uint256 price; }
    CardRegistry public immutable registry;
    mapping(uint256=>Listing) public listings;
    mapping(address=>uint256) public proceeds;
    event Listed(uint256 indexed tokenId,address indexed seller,uint256 price);
    event Cancelled(uint256 indexed tokenId);
    event Purchased(uint256 indexed tokenId,address indexed seller,address indexed buyer,uint256 price);
    event ProceedsWithdrawn(address indexed seller,address indexed recipient,uint256 amount);
    constructor(address registryAddress) Ownable(msg.sender) {require(registryAddress.code.length>0,"Invalid registry");registry=CardRegistry(registryAddress);}
    function list(uint256 tokenId,uint256 price) external whenNotPaused {
        require(price>0 && listings[tokenId].seller==address(0),"Invalid listing");
        registry.lockForSale(tokenId,msg.sender);listings[tokenId]=Listing(msg.sender,price);
        emit Listed(tokenId,msg.sender,price);
    }
    function cancel(uint256 tokenId) external {
        require(listings[tokenId].seller==msg.sender,"Seller only");delete listings[tokenId];registry.unlockSale(tokenId);emit Cancelled(tokenId);
    }
    function buy(uint256 tokenId,uint256 expectedPrice) external payable nonReentrant whenNotPaused {
        Listing memory offer=listings[tokenId];
        require(offer.seller!=address(0)&&offer.seller!=msg.sender,"Invalid buyer or listing");
        require(offer.price==expectedPrice&&msg.value==offer.price,"Price changed or incorrect value");
        delete listings[tokenId];proceeds[offer.seller]+=msg.value;
        registry.settleSale(tokenId,offer.seller,msg.sender);
        emit Purchased(tokenId,offer.seller,msg.sender,msg.value);
    }
    function withdrawProceeds(address payable recipient) external nonReentrant {
        require(recipient!=address(0),"Zero recipient");uint256 value=proceeds[msg.sender];require(value>0,"No proceeds");
        proceeds[msg.sender]=0;(bool ok,)=recipient.call{value:value}("");require(ok,"Transfer failed");emit ProceedsWithdrawn(msg.sender,recipient,value);
    }
    function setPaused(bool value) external onlyOwner {if(value)_pause();else _unpause();}
}
