import axios from "axios";
import { apiClient } from "./risex-core";
import { createPermitParams } from "./create-permit-params";
import { encodeAbiParameters, keccak256, type Hex } from "viem";
import 'dotenv/config';

const updateLeverage = async (
  marketId: number,
  leverageDecimal: string, // e.g., "10" for 10x leverage
  signingKey: `0x${string}`,
  signerAddress: string,
  account: string,
) => {
  try {
    // Contract addresses
    const perpContractAddress = '0x68cAcD54a8c93A3186BF50bE6b78B761F728E1b4' as `0x${string}`;
    const authContractAddress = '0x8d8708f9D87ef522c1f99DD579BF6A051e34C28E' as `0x${string}`;

    // Convert leverage to 18 decimals for encoding
    const leverageWith18Decimals = BigInt(leverageDecimal) * BigInt(10 ** 18);

    // Encode leverage data
    // keccak256(abi.encode(uint256(marketId), uint128(leverage)))
    const encodedData = encodeAbiParameters(
      [
        { name: 'marketId', type: 'uint256' },
        { name: 'leverage', type: 'uint128' }
      ],
      [BigInt(marketId), leverageWith18Decimals]
    ) as Hex;

    // Create permit params with signature
    // Note: createPermitParams will hash this data internally
    const permitParams = await createPermitParams(
      encodedData,
      signingKey,
      account as `0x${string}`,
      signerAddress as `0x${string}`,
      perpContractAddress,
      authContractAddress,
    );

    const response = await apiClient.post('/v1/account/leverage', {
      market_id: marketId.toString(),
      leverage: leverageDecimal, // API wants plain decimal string
      permit_params: {
        account: permitParams.account,
        signer: permitParams.signer,
        deadline: permitParams.deadline,
        signature: permitParams.signature,
        nonce: permitParams.nonce,
      },
    });

    console.log('Leverage updated successfully!');
    console.log('Transaction Hash:', response.data.transaction_hash);

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('Update leverage failed:', error.response?.data?.message || error.message);
      if (error.response?.data) {
        console.error('Error details:', JSON.stringify(error.response.data, null, 2));
      }
    } else {
      console.error('Update leverage failed:', (error as Error).message);
    }
  }
};

// Test execution
(async () => {
  const signingKey = process.env.SIGNING_KEY as `0x${string}`;
  const signerAddress = '0x53Ba200cfc5892B6d7971fF9b609Ead88f5b1347';
  const account = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

  console.log('Using signing key:', signingKey);
  console.log('Using signer address:', signerAddress);

  await updateLeverage(
    1, // BTC market
    '15', // 15x leverage
    signingKey,
    signerAddress,
    account
  );
})();
