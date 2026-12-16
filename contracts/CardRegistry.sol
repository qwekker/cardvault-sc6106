// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Educational custody receipts. A receipt does not authenticate a physical card.
contract CardRegistry is ERC721, Ownable {
    uint256 public constant VERSION = 2;
    enum State { None, Stored, Listed, WithdrawalRequested, Released, WithdrawalReady }
    struct Record { bytes32 certificateKey; State state; string metadataURI; bytes32 deliveryCommitment; }
    mapping(uint256 => Record) public records;
    mapping(bytes32 => bool) public certificateUsed;
    address public marketplace;
    uint256 public nextId = 1;
    bool private settling;
    event Registered(uint256 indexed tokenId, address indexed beneficiary, bytes32 indexed certificateKey);
    event WithdrawalRequested(uint256 indexed tokenId, address indexed holder, bytes32 deliveryCommitment);
    event WithdrawalCancelled(uint256 indexed tokenId);
    event WithdrawalPrepared(uint256 indexed tokenId);
    event Released(uint256 indexed tokenId, address indexed holder, bytes32 deliveryProof);
    event MarketplaceConfigured(address indexed marketplace);
    constructor() ERC721("CardVault Custody Receipt", "CVCR") Ownable(msg.sender) {}
    modifier onlyMarketplace() { require(msg.sender == marketplace && marketplace != address(0), "Marketplace only"); _; }

    function setMarketplace(address target) external onlyOwner {
        require(marketplace == address(0) && target.code.length > 0, "Invalid or already configured");
        marketplace = target;
        emit MarketplaceConfigured(target);
    }
    function register(address beneficiary, string calldata grader, string calldata cert, string calldata uri) external onlyOwner returns (uint256 tokenId) {
        require(beneficiary != address(0), "Zero beneficiary");
        bytes32 g=keccak256(bytes(grader));
        require(g==keccak256("PSA") || g==keccak256("BGS") || g==keccak256("CGC") || g==keccak256("SGC"), "Unsupported grader");
        bytes memory value=bytes(cert); require(value.length >= 4 && value.length <= 50, "Invalid certificate");
        for(uint256 i; i<value.length; ++i) require((value[i]>=0x30 && value[i]<=0x39)||(value[i]>=0x41 && value[i]<=0x5A)||value[i]==0x2D, "Noncanonical certificate");
        require(bytes(uri).length <= 512, "URI too long");
        bytes32 key=keccak256(abi.encode(grader,cert)); require(!certificateUsed[key], "Certificate already registered");
        certificateUsed[key]=true; tokenId=nextId++;
        records[tokenId]=Record(key,State.Stored,uri,bytes32(0));
        _safeMint(beneficiary,tokenId);
        emit Registered(tokenId,beneficiary,key);
    }
    function tokenURI(uint256 tokenId) public view override returns(string memory) { _requireOwned(tokenId); return records[tokenId].metadataURI; }
    function lockForSale(uint256 tokenId, address seller) external onlyMarketplace {
        require(ownerOf(tokenId)==seller && records[tokenId].state==State.Stored,"Not available");
        records[tokenId].state=State.Listed;
    }
    function unlockSale(uint256 tokenId) external onlyMarketplace {
        require(records[tokenId].state==State.Listed,"Not listed"); records[tokenId].state=State.Stored;
    }
    function settleSale(uint256 tokenId,address seller,address buyer) external onlyMarketplace {
        require(records[tokenId].state==State.Listed && ownerOf(tokenId)==seller && buyer!=address(0),"Invalid sale");
        records[tokenId].state=State.Stored; settling=true; _transfer(seller,buyer,tokenId); settling=false;
    }
    function requestWithdrawal(uint256 tokenId,bytes32 deliveryCommitment) external {
        require(ownerOf(tokenId)==msg.sender && records[tokenId].state==State.Stored,"Not withdrawable");
        require(deliveryCommitment!=bytes32(0),"Missing delivery commitment");
        records[tokenId].state=State.WithdrawalRequested; records[tokenId].deliveryCommitment=deliveryCommitment;
        emit WithdrawalRequested(tokenId,msg.sender,deliveryCommitment);
    }
    function cancelWithdrawal(uint256 tokenId) external {
        require(ownerOf(tokenId)==msg.sender && records[tokenId].state==State.WithdrawalRequested,"Not requested");
        records[tokenId].state=State.Stored; records[tokenId].deliveryCommitment=bytes32(0); emit WithdrawalCancelled(tokenId);
    }
    function prepareWithdrawal(uint256 tokenId) external onlyOwner {
        require(records[tokenId].state==State.WithdrawalRequested,"Not requested");
        records[tokenId].state=State.WithdrawalReady;
        emit WithdrawalPrepared(tokenId);
    }
    function completeWithdrawal(uint256 tokenId,bytes32 deliveryProof) external onlyOwner {
        require(records[tokenId].state==State.WithdrawalReady && deliveryProof!=bytes32(0),"Invalid release");
        address holder=ownerOf(tokenId); records[tokenId].state=State.Released; _burn(tokenId);
        emit Released(tokenId,holder,deliveryProof);
    }
    /// @dev Receipts move only through atomic marketplace settlement, not arbitrary ERC721 transfers.
    function _update(address to,uint256 tokenId,address auth) internal override returns(address) {
        address from=_ownerOf(tokenId);
        require(from==address(0)||to==address(0)||settling,"Use marketplace settlement");
        return super._update(to,tokenId,auth);
    }
}
