import { encodePacked, type Hex } from 'viem';

// EIP-712 Type definitions
export const REGISTER_TYPES = {
  EIP712Domain: [
    { name: 'name', type: 'string' },
    { name: 'version', type: 'string' },
    { name: 'chainId', type: 'uint256' },
    { name: 'verifyingContract', type: 'address' },
  ],
  RegisterSigner: [
    { name: 'signer', type: 'address' },
    { name: 'message', type: 'string' },
    { name: 'expiration', type: 'uint40' },
    { name: 'nonce', type: 'uint256' },
  ],
  VerifySigner: [
    { name: 'account', type: 'address' },
    { name: 'nonce', type: 'uint256' },
  ],
};

export const VERIFY_SIGNATURE_TYPES = {
  VerifySignature: [
    { name: 'account', type: 'address' },
    { name: 'target', type: 'address' }, // perp or spot address
    { name: 'hash', type: 'bytes32' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' }, // seconds
  ],
};

// Enum values
export enum OrderSide {
  Long = 0,
  Short = 1,
}

export enum STPMode {
  ExpireMaker = 0,
  ExpireTaker = 1,
  ExpireBoth = 2,
  None = 3,
}

export enum OrderType {
  Market = 0,
  Limit = 1,
}

export enum TimeInForce {
  GoodTillCancelled = 0,
  GoodTillTime = 1,
  FillOrKill = 2,
  ImmediateOrCancel = 3,
}

export enum MarketsId {
    BTC = 1,
    ETH = 2
}

// Place Order Interface
export interface EncodePlaceOrderParams {
  marketId: string;
  size: bigint; // uint128
  price: bigint; // uint128
  side: OrderSide; // 0 = Long/Buy, 1 = Short/Sell
  stpMode: STPMode; // 0-3
  orderType: OrderType; // 0 = Market, 1 = Limit
  postOnly: boolean;
  reduceOnly: boolean;
  timeInForce?: TimeInForce; // Default: GoodTillCancelled (0)
  expiry: number; // uint32, Unix timestamp
}

// Encode place order data into 47 bytes
export const encodePlaceOrderData = ({
  marketId,
  size,
  price,
  side,
  stpMode,
  orderType,
  postOnly,
  reduceOnly,
  timeInForce = TimeInForce.GoodTillCancelled,
  expiry,
}: EncodePlaceOrderParams): Hex => {
  // Pack flags into a single uint8 byte:
  // bit 0: side (0 = Long/Buy, 1 = Short/Sell)
  // bit 1: postOnly
  // bit 2: reduceOnly
  // bits 3-4: stpMode (2 bits)
  // bits 5-7: unused
  let flags = 0;
  if (side === OrderSide.Short) flags |= 0x01; // bit 0
  if (postOnly) flags |= 0x02; // bit 1
  if (reduceOnly) flags |= 0x04; // bit 2
  flags |= stpMode << 3; // bits 3-4

  // Binary layout (47 bytes total):
  // bytes[0:8]    - marketId (uint64, 8 bytes)
  // bytes[8:24]   - size (uint128, 16 bytes)
  // bytes[24:40]  - price (uint128, 16 bytes)
  // bytes[40]     - flags (uint8, 1 byte)
  // bytes[41]     - orderType (uint8, 1 byte)
  // bytes[42]     - timeInForce (uint8, 1 byte)
  // bytes[43:47]  - expiry (uint32, 4 bytes)
  return encodePacked(
    ['uint64', 'uint128', 'uint128', 'uint8', 'uint8', 'uint8', 'uint32'],
    [BigInt(marketId), size, price, flags, orderType, timeInForce, expiry],
  );
};