// assuming it's gonna be a package, compartmentalizing functions here

import axios from "axios";
import dayjs from "dayjs";
import { riseTestnet } from "viem/chains";

export function hashToUint32(input: string) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return hash >>> 0;
}

const API_BASE_URL = 'https://api.testnet.rise.trade';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 30000,
});


export const getRISExDomain = (authContractAddress: string) => ({
  name: 'RISEx',
  version: '1',
  chainId: riseTestnet.id,
  verifyingContract: authContractAddress,
});

// Create nonce
export function nowInNano() {
  const rand6Digits = Math.round(Math.random() * 1000000)
    .toString()
    .padStart(6, '0');
  return `${dayjs().valueOf()}${rand6Digits}`;
};

export const createClientNonce = (address: string | undefined) => {
  const baseNonce = nowInNano();
  const secondOfNonce = baseNonce.slice(0, -9);
  return baseNonce.slice(0, -6) + hashToUint32(`${secondOfNonce}${address?.toLowerCase()}`).toString().slice(-6);
};

