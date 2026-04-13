const DEVNET_RPC = 'https://api.devnet.solana.com';

let walletAddress = null;

// Connect Phantom wallet
async function connectWallet() {
  try {
    if (!window.solana || !window.solana.isPhantom) {
      alert('Phantom wallet not found!\n\nInstall it from phantom.app, then refresh this page.');
      return;
    }
    const resp = await window.solana.connect();
    walletAddress = resp.publicKey.toString();
    return walletAddress;
  } catch (e) {
    alert('Connection cancelled.');
    return null;
  }
}

// Disconnect wallet
function disconnectWallet() {
  if (window.solana) window.solana.disconnect();
  walletAddress = null;
}

// Fetch SOL balance from Devnet
async function fetchBalance(address) {
  try {
    const res = await fetch(DEVNET_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1,
        method: 'getBalance',
        params: [address]
      })
    });
    const data = await res.json();
    return (data.result.value / 1e9).toFixed(4);
  } catch {
    return null;
  }
}

// Get latest blockhash
async function getLatestBlockhash() {
  const res = await fetch(DEVNET_RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0', id: 1,
      method: 'getLatestBlockhash',
      params: [{ commitment: 'finalized' }]
    })
  });
  const data = await res.json();
  return data.result.value.blockhash;
}

// Send SOL using Phantom's signAndSendTransaction
// Requires @solana/web3.js loaded on the page
async function sendSOL(toAddress, amountSOL) {
  if (!window.solana || !walletAddress) throw new Error('Wallet not connected');

  const { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } = window.solanaWeb3;

  const connection = new Connection(DEVNET_RPC, 'confirmed');
  const fromPubkey = new PublicKey(walletAddress);
  const toPubkey = new PublicKey(toAddress);
  const lamports = Math.round(amountSOL * LAMPORTS_PER_SOL);

  const transaction = new Transaction().add(
    SystemProgram.transfer({ fromPubkey, toPubkey, lamports })
  );

  transaction.feePayer = fromPubkey;
  transaction.recentBlockhash = await getLatestBlockhash();

  const { signature } = await window.solana.signAndSendTransaction(transaction);
  return signature;
}

// Generate a payment request link
function generatePaymentLink(toAddress, amountSOL, memo) {
  const base = window.location.origin + window.location.pathname.replace('index.html', '');
  const params = new URLSearchParams({
    to: toAddress,
    amount: amountSOL,
    memo: memo || 'Payment'
  });
  return base + 'pay.html?' + params.toString();
}

// Parse payment params from URL
function getPaymentParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    to: params.get('to'),
    amount: params.get('amount'),
    memo: params.get('memo') || 'Payment'
  };
}

// Shorten address for display
function shortAddress(addr) {
  if (!addr) return '';
  return addr.slice(0, 6) + '...' + addr.slice(-4);
}
