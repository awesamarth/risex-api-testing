import dayjs from "dayjs";
import { Hex, keccak256 } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { createClientNonce, getRISExDomain } from "./risex-core";
import { VERIFY_SIGNATURE_TYPES, encodePlaceOrderData, OrderSide, OrderType, STPMode, TimeInForce } from "./types";

const createPermitParams = async (
  encodedData: Hex,
  signingKey: `0x${string}`, // The signing key from registerSigner
  account: `0x${string}`,
  signerAddress: `0x${string}`, // The signer address from registerSigner
  perpContractAddress: `0x${string}`,
  authContractAddress: `0x${string}`,
) => {
  const signerAccount = privateKeyToAccount(signingKey);

  // Hash the encoded data before signing
  const messageHash = keccak256(encodedData);

  // Create nonce
  const nonce = createClientNonce(account);

  // Set deadline (typically 7 days from now, in seconds)
  const deadline = dayjs().add(7, 'day').unix();

  // Sign the hash with signer's private key using EIP-712
  const domain = getRISExDomain(authContractAddress);
  const signature = await signerAccount.signTypedData({
    domain: domain as any,
    types: { VerifySignature: VERIFY_SIGNATURE_TYPES.VerifySignature },
    message: {
      account,
      target: perpContractAddress,
      hash: messageHash,
      nonce: BigInt(nonce),
      deadline: BigInt(deadline),
    },
    primaryType: 'VerifySignature',
  });

  return {
    account: account,
    signer: signerAddress,
    deadline: deadline.toString(),
    signature: signature,
    nonce: nonce,
  };
};

export { createPermitParams };

// Test execution
// (async () => {
//   // Example: Creating permit params for some encoded data
//   const AUTH_CONTRACT = '0x8d8708f9D87ef522c1f99DD579BF6A051e34C28E' as `0x${string}`;
//   const PERP_CONTRACT = '0x68cAcD54a8c93A3186BF50bE6b78B761F728E1b4' as `0x${string}`;

//   // These would come from registerSigner
//   const signingKey = '0x3ce4707d92f7952bbe675bf20deb5d9d02e26d65ce53e9d0896f76f4af727dba' as `0x${string}`;
//   const signerAddress = '0x0f0EB428634e44d8D60e6366e7C75944994e9CEb' as `0x${string}`;
//   const account = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266' as `0x${string}`;

//   // Create actual encoded order data
//   const encodedData = encodePlaceOrderData({
//     marketId: '1', // BTC market
//     size: BigInt('1000000000000000000'), // 1 token with 18 decimals
//     price: BigInt('50000000000000000000000'), // 50000 with 18 decimals
//     side: OrderSide.Long,
//     stpMode: STPMode.None,
//     orderType: OrderType.Limit,
//     postOnly: false,
//     reduceOnly: false,
//     timeInForce: TimeInForce.GoodTillCancelled,
//     expiry: Math.floor(Date.now() / 1000) + 86400, // 24 hours from now
//   });

//   const permitParams = await createPermitParams(
//     encodedData,
//     signingKey,
//     account,
//     signerAddress,
//     PERP_CONTRACT,
//     AUTH_CONTRACT
//   );

//   console.log('Permit params created:', permitParams);
// })();