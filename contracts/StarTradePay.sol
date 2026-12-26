// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
}

/// @title StarTradePay
/// @notice Per-order USDC settlement on Arc. Prices are set per service slot by the owner.
contract StarTradePay {
    IERC20 public immutable usdc;
    address public immutable treasury;
    address public owner;
    mapping(uint8 => uint256) public price;
    mapping(bytes32 => bool) public used;

    event OrderPaid(bytes32 indexed orderRef, uint8 indexed slot, address indexed payer, uint256 amount);

    constructor(address usdc_, address treasury_) {
        require(usdc_ != address(0) && treasury_ != address(0), "zero addr");
        usdc = IERC20(usdc_);
        treasury = treasury_;
        owner = msg.sender;
    }

    function setPrice(uint8 slot, uint256 amount) external {
        require(msg.sender == owner, "owner");
        price[slot] = amount;
    }

    function transferOwnership(address next) external {
        require(msg.sender == owner, "owner");
        require(next != address(0), "zero");
        owner = next;
    }

    /// @notice Pay for one order. Caller must approve this contract for the service price first.
    function pay(bytes32 orderRef, uint8 slot) external {
        require(!used[orderRef], "order used");
        uint256 amt = price[slot];
        require(amt > 0, "no price");
        used[orderRef] = true;
        require(usdc.transferFrom(msg.sender, treasury, amt), "transfer failed");
        emit OrderPaid(orderRef, slot, msg.sender, amt);
    }
}
