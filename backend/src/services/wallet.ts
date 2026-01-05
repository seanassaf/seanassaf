import { ethers } from 'ethers';
import { encrypt, decrypt } from './encryption';
import prisma from '../db';

const provider = new ethers.JsonRpcProvider(process.env.TEMPO_RPC_URL);

export async function createWallet(userId: string) {
  // Generate new wallet
  const wallet = ethers.Wallet.createRandom();

  // Encrypt private key before storing
  const encryptedPrivateKey = encrypt(wallet.privateKey);

  // Store wallet in database
  const dbWallet = await prisma.wallet.create({
    data: {
      userId,
      address: wallet.address,
      encryptedPrivateKey,
    },
  });

  return {
    address: dbWallet.address,
    balance: '0',
  };
}

export async function getWalletBalance(address: string): Promise<string> {
  try {
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  } catch (error) {
    console.error('Error fetching balance:', error);
    return '0';
  }
}

export async function getWalletByUserId(userId: string) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
  });

  if (!wallet) {
    return null;
  }

  // Get current balance
  const balance = await getWalletBalance(wallet.address);

  // Update balance in database
  await prisma.wallet.update({
    where: { id: wallet.id },
    data: { balance },
  });

  return {
    address: wallet.address,
    balance,
  };
}

export async function getWalletSigner(userId: string): Promise<ethers.Wallet> {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
  });

  if (!wallet) {
    throw new Error('Wallet not found');
  }

  // Decrypt private key
  const privateKey = decrypt(wallet.encryptedPrivateKey);

  // Create wallet instance connected to provider
  return new ethers.Wallet(privateKey, provider);
}

export async function sendTransaction(
  userId: string,
  toAddress: string,
  amount: string,
  tokenAddress?: string
): Promise<{ txHash: string; status: string }> {
  const signer = await getWalletSigner(userId);

  if (tokenAddress) {
    // ERC20 token transfer
    const erc20Abi = [
      'function transfer(address to, uint256 amount) returns (bool)',
    ];
    const tokenContract = new ethers.Contract(tokenAddress, erc20Abi, signer);
    const amountInWei = ethers.parseUnits(amount, 18);

    const tx = await tokenContract.transfer(toAddress, amountInWei);
    await tx.wait();

    return {
      txHash: tx.hash,
      status: 'completed',
    };
  } else {
    // Native token transfer
    const amountInWei = ethers.parseEther(amount);

    const tx = await signer.sendTransaction({
      to: toAddress,
      value: amountInWei,
    });

    await tx.wait();

    return {
      txHash: tx.hash,
      status: 'completed',
    };
  }
}
