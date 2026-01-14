import axios from 'axios';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { keccak256, type Hex } from 'viem';
import { apiClient, createClientNonce, getRISExDomain } from './risex-core';
import { REGISTER_TYPES } from './types';
import dayjs from 'dayjs';
import 'dotenv/config';




// Generate a new private key for the signer
const signingKey = generatePrivateKey();
const signerAccount = privateKeyToAccount(signingKey);
const signerAddress = signerAccount.address; // This is your signer address


const createSignerSignature = async (
  account: `0x${string}`,
  authContractAddress: `0x${string}`,
) => {
  // Generate a new private key for the signer
  const signingKey = generatePrivateKey();
  const signerAccount = privateKeyToAccount(signingKey);
  const signerAddress = signerAccount.address;
  
  // Create nonce
  const nonce = createClientNonce(account);
  const domain = getRISExDomain(authContractAddress);

  // Sign with the signer's private key
  const signingKeySignature = await signerAccount.signTypedData({
    domain: domain as any,
    types: { VerifySigner: REGISTER_TYPES.VerifySigner },
    message: {
      account,
      nonce, // Note: nonce is a string, not BigInt
    },
    primaryType: 'VerifySigner',
  });

  return {
    signerAddress,
    signingKeySignature,
    signingKey, // Store this securely for future use
    nonce,
  };
};


const createAccountSignature = async (
  signerAddress: `0x${string}`,
  nonce: string,
  authContractAddress: `0x${string}`,
  // You'll need a wallet provider (like wagmi, ethers, etc.)
  signTypedDataAsync: (data: any) => Promise<string>,
) => {
  const registerMessage = {
    signer: signerAddress,
    message: 'Please sign in with your wallet to access RISEx.',
    nonce,
    expiration: dayjs().add(7, 'day').unix(), // 7 days from now
  };

  const domain = getRISExDomain(authContractAddress);
  
  // User signs with their wallet
  const accountSignature = await signTypedDataAsync({
    types: REGISTER_TYPES,
    message: {
      signer: registerMessage.signer,
      message: registerMessage.message,
      nonce: BigInt(registerMessage.nonce),
      expiration: BigInt(registerMessage.expiration),
    },
    primaryType: 'RegisterSigner',
    domain: domain as any,
  });

  return {
    accountSignature,
    registerMessage,
  };
};

const registerSigner = async (
  account: `0x${string}`,
  authContractAddress: `0x${string}`,
  signTypedDataAsync: (data: any) => Promise<string>,
) => {
  try {
    // Step 1: Generate signer and create signer signature
    const { signerAddress, signingKeySignature, signingKey, nonce } =
      await createSignerSignature(account, authContractAddress);

    // Step 2: Get user wallet signature
    const { accountSignature, registerMessage } = await createAccountSignature(
      signerAddress,
      nonce,
      authContractAddress,
      signTypedDataAsync,
    );

    // Step 3: Register via API
    const response = await apiClient.post('/v1/auth/register-signer', {
      account: account,
      signer: registerMessage.signer,
      message: registerMessage.message,
      nonce: registerMessage.nonce,
      expiration: registerMessage.expiration.toString(),
      account_signature: accountSignature, // Note: uses account_signature, not signature
      signer_signature: signingKeySignature, // Note: uses signer_signature, not signature
    });

    if (response.data) {
      console.log('Signer registered successfully:', {
        account,
        signer: signerAddress,
        signingKey, // Store this securely!
        expiration: registerMessage.expiration,
      });

      // IMPORTANT: Store signingKey securely for future API calls
      return {
        signer: signerAddress,
        signingKey, // Keep this secret!
      };
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('Failed to register signer:', error.response?.data?.message || error.message);
    } else {
      console.error('Failed to register signer:', error);
    }
    throw error;
  }
};

// Test execution
(async () => {
  const AUTH_CONTRACT = '0x8d8708f9D87ef522c1f99DD579BF6A051e34C28E' as `0x${string}`;

  // Setup wallet from private key
  const privateKey = process.env.PRIVATE_KEY as `0x${string}`;
  if (!privateKey) {
    throw new Error('PRIVATE_KEY not found in .env file');
  }

  const walletAccount = privateKeyToAccount(privateKey);

  // Create signTypedDataAsync function using viem
  const signTypedDataAsync = async (data: any) => {
    return await walletAccount.signTypedData(data);
  };

  // Call registerSigner
  await registerSigner(
    walletAccount.address,
    AUTH_CONTRACT,
    signTypedDataAsync
  );
})();

