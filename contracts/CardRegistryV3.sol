// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

interface ICardMarketV3 { function registry() external view returns (address); }

/// @notice Testnet custody receipts. Physical evidence and arbitration remain trusted off-chain inputs.
contract CardRegistryV3 is ERC721, AccessControl, ReentrancyGuard, Pausable {
    uint256 public constant VERSION = 3;
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant CUSTODIAN_ROLE = keccak256("CUSTODIAN_ROLE");
    bytes32 public constant ARBITER_ROLE = keccak256("ARBITER_ROLE");
    enum State { None, Stored, Listed, WithdrawalRequested, Released, WithdrawalReady, Shipped, Disputed, Compensated }
    enum Resolution { Delivered, ReturnedToVault, CompensateHolder }
    struct Record {
        bytes32 certificateKey;
        State state;
        string metadataURI;
        bytes32 deliveryCommitment;
        address custodian;
        uint256 bond;
        bytes32 marketKey;
    }
    struct Withdrawal {
        uint256 shipBy;
        uint256 challengeEnds;
        bytes32 trackingCommitment;
        bytes32 disputeCommitment;
        State disputedFrom;
    }
    mapping(uint256 => Record) public records;
    mapping(uint256 => Withdrawal) public withdrawals;
    mapping(bytes32 => bool) public certificateUsed;
    mapping(address => uint256) public bondDeposits;
    mapping(address => uint256) public reservedBond;
    mapping(address => uint256) public compensation;
    uint256 public totalBondDeposits;
    uint256 public totalCompensation;
    uint256 public immutable shippingWindow;
    uint256 public immutable challengeWindow;
    address public marketplace;
    uint256 public nextId = 1;
    bool private settling;

    event Registered(uint256 indexed tokenId, address indexed beneficiary, address indexed custodian, bytes32 certificateKey, bytes32 marketKey, uint256 bond);
    event MarketplaceConfigured(address indexed marketplace);
    event BondDeposited(address indexed custodian, uint256 amount);
    event BondWithdrawn(address indexed custodian, address indexed recipient, uint256 amount);
    event BondIncreased(uint256 indexed tokenId, uint256 amount);
    event WithdrawalRequested(uint256 indexed tokenId, address indexed holder, bytes32 deliveryCommitment, uint256 shipBy);
    event WithdrawalCancelled(uint256 indexed tokenId);
    event WithdrawalPrepared(uint256 indexed tokenId);
    event Shipped(uint256 indexed tokenId, bytes32 trackingCommitment, uint256 challengeEnds);
    event Disputed(uint256 indexed tokenId, address indexed holder, bytes32 evidenceCommitment);
    event Resolved(uint256 indexed tokenId, Resolution resolution, bytes32 evidenceCommitment);
    event Released(uint256 indexed tokenId, address indexed holder, bool timedOut);
    event Compensated(uint256 indexed tokenId, address indexed holder, uint256 amount);
    event CompensationWithdrawn(address indexed holder, address indexed recipient, uint256 amount);

    constructor(uint256 shippingSeconds, uint256 challengeSeconds) ERC721("CardVault Custody Receipt V3", "CVCR3") {
        require(shippingSeconds >= 60 && challengeSeconds >= 60 && shippingSeconds <= 30 days && challengeSeconds <= 30 days, "Invalid windows");
        shippingWindow = shippingSeconds;
        challengeWindow = challengeSeconds;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(CUSTODIAN_ROLE, msg.sender);
        _grantRole(ARBITER_ROLE, msg.sender);
        _setRoleAdmin(CUSTODIAN_ROLE, ADMIN_ROLE);
        _setRoleAdmin(ARBITER_ROLE, ADMIN_ROLE);
    }
    modifier onlyMarketplace() { require(msg.sender == marketplace && marketplace != address(0), "Marketplace only"); _; }
    modifier assignedCustodian(uint256 id) {
        _checkRole(CUSTODIAN_ROLE);
        require(records[id].custodian == msg.sender, "Different custodian"); _;
    }
    function supportsInterface(bytes4 id) public view override(ERC721, AccessControl) returns (bool) { return super.supportsInterface(id); }
    function setMarketplace(address target) external onlyRole(ADMIN_ROLE) {
        require(marketplace == address(0) && target.code.length > 0, "Invalid or already configured");
        require(ICardMarketV3(target).registry() == address(this), "Wrong registry");
        marketplace = target;
        emit MarketplaceConfigured(target);
    }
    function setPaused(bool value) external onlyRole(ADMIN_ROLE) { if (value) _pause(); else _unpause(); }
    function depositBond() external payable { require(msg.value > 0, "Zero deposit"); bondDeposits[msg.sender] += msg.value; totalBondDeposits += msg.value; emit BondDeposited(msg.sender, msg.value); }
    function availableBond(address custodian) public view returns (uint256) { return bondDeposits[custodian] - reservedBond[custodian]; }
    function withdrawBond(uint256 amount, address payable recipient) external nonReentrant {
        require(recipient != address(0) && amount > 0 && amount <= availableBond(msg.sender), "Bond unavailable");
        bondDeposits[msg.sender] -= amount; totalBondDeposits -= amount;
        (bool ok,) = recipient.call{value: amount}(""); require(ok, "Transfer failed");
        emit BondWithdrawn(msg.sender, recipient, amount);
    }
    function register(address beneficiary, string calldata grader, string calldata cert, string calldata uri, bytes32 marketKey, uint256 bond) external onlyRole(CUSTODIAN_ROLE) whenNotPaused nonReentrant returns (uint256 tokenId) {
        require(beneficiary != address(0), "Zero beneficiary");
        require(bond > 0 && availableBond(msg.sender) >= bond, "Insufficient bond");
        require(marketKey != bytes32(0), "Missing market key");
        bytes32 g = keccak256(bytes(grader));
        require(g == keccak256("PSA") || g == keccak256("BGS") || g == keccak256("CGC") || g == keccak256("SGC"), "Unsupported grader");
        bytes memory value = bytes(cert); require(value.length >= 4 && value.length <= 50, "Invalid certificate");
        for (uint256 i; i < value.length; ++i) require((value[i] >= 0x30 && value[i] <= 0x39) || (value[i] >= 0x41 && value[i] <= 0x5A) || value[i] == 0x2D, "Noncanonical certificate");
        require(bytes(uri).length <= 2048, "URI too long");
        bytes32 key = keccak256(abi.encode(grader, cert)); require(!certificateUsed[key], "Certificate already registered");
        certificateUsed[key] = true; tokenId = nextId++;
        records[tokenId] = Record(key, State.Stored, uri, bytes32(0), msg.sender, bond, marketKey);
        reservedBond[msg.sender] += bond;
        _safeMint(beneficiary, tokenId);
        emit Registered(tokenId, beneficiary, msg.sender, key, marketKey, bond);
    }
    function increaseCardBond(uint256 id, uint256 amount) external assignedCustodian(id) {
        require(records[id].state == State.Stored && amount > 0 && availableBond(msg.sender) >= amount, "Bond unavailable");
        records[id].bond += amount; reservedBond[msg.sender] += amount;
        emit BondIncreased(id, amount);
    }
    function tokenURI(uint256 id) public view override returns (string memory) { _requireOwned(id); return records[id].metadataURI; }
    function saleTerms(uint256 id) external view returns (address custodian, uint256 bond, bytes32 marketKey) {
        Record storage r = records[id]; return (r.custodian, r.bond, r.marketKey);
    }
    function lockForSale(uint256 id, address seller) external onlyMarketplace whenNotPaused {
        Record storage r = records[id];
        require(ownerOf(id) == seller && r.state == State.Stored, "Not available");
        require(hasRole(CUSTODIAN_ROLE, r.custodian), "Inactive custodian"); r.state = State.Listed;
    }
    function unlockSale(uint256 id) external onlyMarketplace {
        require(records[id].state == State.Listed, "Not listed"); records[id].state = State.Stored;
    }
    function settleSale(uint256 id, address seller, address buyer) external onlyMarketplace whenNotPaused {
        Record storage r = records[id];
        require(r.state == State.Listed && ownerOf(id) == seller && buyer != address(0), "Invalid sale");
        require(hasRole(CUSTODIAN_ROLE, r.custodian), "Inactive custodian");
        r.state = State.Stored; settling = true; _transfer(seller, buyer, id); settling = false;
    }
    function requestWithdrawal(uint256 id, bytes32 commitment) external {
        Record storage r = records[id];
        require(ownerOf(id) == msg.sender && r.state == State.Stored, "Not withdrawable");
        require(commitment != bytes32(0), "Missing commitment");
        r.state = State.WithdrawalRequested; r.deliveryCommitment = commitment;
        withdrawals[id] = Withdrawal(block.timestamp + shippingWindow, 0, bytes32(0), bytes32(0), State.None);
        emit WithdrawalRequested(id, msg.sender, commitment, withdrawals[id].shipBy);
    }
    function cancelWithdrawal(uint256 id) external {
        require(ownerOf(id) == msg.sender && records[id].state == State.WithdrawalRequested, "Cannot cancel");
        records[id].state = State.Stored; records[id].deliveryCommitment = bytes32(0); delete withdrawals[id];
        emit WithdrawalCancelled(id);
    }
    function prepareWithdrawal(uint256 id) external assignedCustodian(id) {
        require(records[id].state == State.WithdrawalRequested && block.timestamp <= withdrawals[id].shipBy, "Cannot prepare");
        records[id].state = State.WithdrawalReady; emit WithdrawalPrepared(id);
    }
    function markShipped(uint256 id, bytes32 commitment) external assignedCustodian(id) {
        require(records[id].state == State.WithdrawalReady && block.timestamp <= withdrawals[id].shipBy, "Cannot ship");
        require(commitment != bytes32(0), "Missing commitment");
        records[id].state = State.Shipped;
        withdrawals[id].trackingCommitment = commitment; withdrawals[id].challengeEnds = block.timestamp + challengeWindow;
        emit Shipped(id, commitment, withdrawals[id].challengeEnds);
    }
    function confirmReceipt(uint256 id) external {
        require(ownerOf(id) == msg.sender && records[id].state == State.Shipped, "Cannot confirm");
        _release(id, false);
    }
    function finalizeAfterTimeout(uint256 id) external {
        require(records[id].state == State.Shipped && block.timestamp > withdrawals[id].challengeEnds, "Challenge active or disputed");
        _release(id, true);
    }
    function openDispute(uint256 id, bytes32 evidence) external {
        require(ownerOf(id) == msg.sender && evidence != bytes32(0), "Invalid dispute");
        State s = records[id].state;
        bool shippingExpired = (s == State.WithdrawalRequested || s == State.WithdrawalReady) && block.timestamp > withdrawals[id].shipBy;
        require(shippingExpired || (s == State.Shipped && block.timestamp <= withdrawals[id].challengeEnds), "Dispute unavailable");
        withdrawals[id].disputedFrom = s; withdrawals[id].disputeCommitment = evidence;
        records[id].state = State.Disputed; emit Disputed(id, msg.sender, evidence);
    }
    /// @dev The arbiter must inspect off-chain evidence. Returning to storage requires verified physical custody.
    function resolveDispute(uint256 id, Resolution resolution, bytes32 evidence) external onlyRole(ARBITER_ROLE) {
        Record storage r = records[id];
        require(r.state == State.Disputed && evidence != bytes32(0), "Invalid resolution");
        if (resolution == Resolution.Delivered) {
            require(withdrawals[id].disputedFrom == State.Shipped, "Never shipped"); _release(id, false);
        } else if (resolution == Resolution.ReturnedToVault) {
            r.state = State.Stored; r.deliveryCommitment = bytes32(0); delete withdrawals[id];
        } else {
            address holder = ownerOf(id); uint256 amount = r.bond;
            r.state = State.Compensated; reservedBond[r.custodian] -= amount;
            bondDeposits[r.custodian] -= amount; totalBondDeposits -= amount;
            compensation[holder] += amount; totalCompensation += amount;
            _burn(id); emit Compensated(id, holder, amount);
        }
        emit Resolved(id, resolution, evidence);
    }
    function withdrawCompensation(address payable recipient) external nonReentrant {
        uint256 amount = compensation[msg.sender]; require(amount > 0 && recipient != address(0), "No compensation");
        compensation[msg.sender] = 0; totalCompensation -= amount;
        (bool ok,) = recipient.call{value: amount}(""); require(ok, "Transfer failed");
        emit CompensationWithdrawn(msg.sender, recipient, amount);
    }
    function _release(uint256 id, bool timedOut) private {
        Record storage r = records[id]; address holder = ownerOf(id);
        r.state = State.Released; reservedBond[r.custodian] -= r.bond; _burn(id);
        emit Released(id, holder, timedOut);
    }
    function _update(address to, uint256 id, address auth) internal override returns (address) {
        require(_ownerOf(id) == address(0) || to == address(0) || settling, "Use marketplace");
        return super._update(to, id, auth);
    }
}
