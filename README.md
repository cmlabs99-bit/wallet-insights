# Wallet Insights

[![CI](https://github.com/cmlabs99-bit/wallet-insights/actions/workflows/ci.yml/badge.svg)](https://github.com/cmlabs99-bit/wallet-insights/actions/workflows/ci.yml)

https://github.com/user-attachments/assets/e852e5ce-0fbc-4812-8a7c-d4da6eac1155

![Wallet Insights demo — connect, analyze with a local LLM, save the report hash on-chain](docs/wallet-insights-demo.gif)

Wallet Insights is a full-stack Web3 portfolio application that analyzes Ethereum wallet activity and anchors verifiable report hashes on-chain.

Built with **React, TypeScript, FastAPI, Python, Solidity, Hardhat, wagmi, and viem**, it demonstrates wallet connectivity, blockchain data retrieval, structured AI analysis, deterministic report hashing, and smart-contract interactions.

The application supports Claude-powered analysis, optional local LLM integration, and a rules-based fallback that works without paid AI API access.

Users can connect a wallet, inspect its activity, generate an analysis report, and save the report hash to an Ethereum-compatible smart contract through a wallet-signed transaction.

```
┌──────────────────────┐   HTTP (JSON)   ┌───────────────────────┐   JSON-RPC / Etherscan
│  dashboard/          │ ──────────────▶ │  ai-service/          │ ─────────────────────▶  Sepolia
│  React + wagmi/viem  │ ◀────────────── │  FastAPI + Claude     │
│  MetaMask (injected) │  report + hash  └───────────────────────┘
│                      │
│   saveInsight(hash)  │   wallet signs tx    ┌───────────────────────┐
│ ─────────────────────┼─────────────────────▶│  contracts/           │  on Sepolia / Hardhat
│   latestInsights()   │   read              │  InsightRegistry.sol  │
└──────────────────────┘                     └───────────────────────┘
```

**Design rule that holds the whole thing together:** the AI service never touches a private
key, and the chain never stores the report text. The service _reads_ the chain and returns
`report_json` + `report_hash` (keccak256 of the canonical JSON). The _wallet_ signs the
`saveInsight(hash)` transaction in the browser. Anyone with the JSON can recompute the hash
and compare it with what's on-chain.

## Folders

| Folder        | Stack                                  | Purpose                                                  |
| ------------- | -------------------------------------- | -------------------------------------------------------- |
| `contracts/`  | Solidity 0.8.24, Hardhat, ethers v6    | `InsightRegistry` + tests + deploy script                |
| `ai-service/` | Python 3.11+, FastAPI, Anthropic SDK   | Reads wallet data, asks Claude for a structured report   |
| `dashboard/`  | React 18, Vite, TypeScript, wagmi/viem | Wallet connect, overview, AI panel, on-chain history     |
| `shared/`     | JSON                                   | Contract ABI and persistent network deployment addresses |

## Run it locally (all four parts)

Prereqs: Node 20+, Python 3.11+, MetaMask (or any injected wallet).

### 0. Env

```bash
cp .env.example .env
# Fill in ANTHROPIC_API_KEY (optional — without it a rules-based fallback runs),
# and ETHERSCAN_API_KEY (optional — without it there is no tx history, only balance).
```

### 1. Contracts — test, then run a local chain and deploy

```bash
cd contracts
npm ci

# Run Solidity smart contract tests
npm test                 # 4 tests passed

# Compile Solidity contracts
npx hardhat compile      # Successful; nothing to recompile

# Terminal A: start local Hardhat blockchain
npm run node

# Terminal B: deploy the contract
npm run deploy:local
```

**Note:** `npm run deploy:local` automatically updates
`dashboard/.env.local` with the local contract address.

Import one of the printed Hardhat private keys into MetaMask (a throwaway "Hardhat" account)
and add the network `http://127.0.0.1:8545`, chain id `31337`.

### 2. AI service

Linux/macOS:

```bash
cd ai-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -v
python -m uvicorn app.main:app --reload --port 8000
# http://localhost:8000/docs for the interactive API
```

Windows PowerShell:

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
# http://localhost:8000/docs for the interactive API
```

Note: `RPC_URL`/`CHAIN_ID` in `.env` decide which chain the service _reads_. For the local
Hardhat chain set `CHAIN_ID=31337` and `RPC_URL=http://127.0.0.1:8545` (Etherscan has no data
for it, so leave `ETHERSCAN_API_KEY` empty). For Sepolia leave the defaults.

### 3. Dashboard

```bash
cd dashboard
npm install
npm run dev          # http://localhost:5173
```

Connect → Overview loads → **Analyze this wallet** → **Save hash on-chain** → it appears under
"Saved on-chain".

### 4. Going to Sepolia

1. Get Sepolia ETH from a faucet into a throwaway account; put its key in `DEPLOYER_PRIVATE_KEY`.
2. `cd contracts && npm run deploy:sepolia` → the Sepolia address is added to `shared/InsightRegistry.json`.
3. Set `CHAIN_ID=11155111` for the AI service, switch MetaMask to Sepolia, done.

## Build and Test Verification

The project was tested locally on Windows using Python 3.11.9.

| Component            | Command               | Result              |
| -------------------- | --------------------- | ------------------- |
| Python/FastAPI       | `python -m pytest -v` | ✅ 6 tests passed   |
| React/TypeScript     | `npm run build`       | ✅ Build successful |
| Solidity/Hardhat     | `npm test`            | ✅ 4 tests passed   |
| Solidity compilation | `npx hardhat compile` | ✅ Up to date       |

### Local End-to-End Verification

The following workflow was successfully tested using the local Hardhat blockchain (chain ID `31337`), MetaMask, FastAPI, and the React dashboard:

1. Connect MetaMask to the local Hardhat network.
2. Retrieve the connected wallet's balance and transaction count.
3. Generate a rules-based wallet analysis.
4. Calculate a Keccak256 hash of the generated report.
5. Submit the report hash to the `InsightRegistry` smart contract.
6. Confirm that the transaction was mined.
7. Retrieve and display the saved report in the dashboard's on-chain history.

The GitHub Actions CI workflow also successfully completed all three jobs: Dashboard Build, Python Tests, and Solidity Tests.

These results establish local functional verification and CI validation, not production security certification.

### Backend Test Coverage

The Python test suite verifies:

- API health checks
- Invalid wallet address validation
- Report hash consistency
- Rules-based wallet analysis
- Schema-constrained LLM response handling
- Canonical JSON hashing

### Smart Contract Test Coverage

The Solidity tests verify:

- Saving insights and emitting events
- Isolation of insights between wallets
- Retrieving insights in reverse chronological order
- Rejecting invalid inputs

### Frontend Build

The React dashboard successfully passed TypeScript
validation and the Vite production build.

**Verification summary:** 10 automated tests passed,
and the frontend production build completed successfully.

These results establish local build and test success.
The automated tests and local end-to-end verification confirm
the tested development workflows. They do not establish production
readiness or comprehensive security assurance.

## Guided tour — read these in order

1. **`contracts/contracts/InsightRegistry.sol`** (70 lines). One struct, one mapping, one event,
   two custom errors. Note what is _not_ stored: the report. Then read
   **`contracts/test/InsightRegistry.test.js`** — each test is one behaviour; the last one shows
   how custom errors are asserted.
2. **`ai-service/app/schemas.py`** — the contract between every layer. The same shapes appear in
   `dashboard/src/api.ts`. If you change one, change the other.
3. **`ai-service/app/chain.py`** — two raw JSON-RPC calls (balance, nonce) and one Etherscan call.
   No web3 library; seeing the raw calls demystifies what libraries do for you.
4. **`ai-service/app/llm.py`** — the interesting part. `INSIGHT_TOOL` is a JSON schema; Claude is
   forced (`tool_choice`) to "call" it, so the answer is typed data, never free text to parse.
   `analyze_with_rules` is the offline fallback and the thing tests exercise.
5. **`ai-service/app/report.py`** — canonical JSON + keccak256. Why canonical? Key order must not
   change the hash.
6. **`dashboard/src/wagmi.ts`** — chains, connector, transports: the entire wallet setup.
7. **`dashboard/src/components/InsightPanel.tsx`** — `useMutation` for the API call,
   `useWriteContract` for the transaction, `useWaitForTransactionReceipt` to know it mined. That
   trio is most of dApp front-end work.
8. **`contracts/scripts/deploy.js`** — deploys `InsightRegistry` and updates the appropriate deployment configuration. Local Hardhat deployments write their temporary contract address to the Git-ignored `dashboard/.env.local` file. Other configured network deployments, such as Sepolia, update `shared/InsightRegistry.json`. This separates temporary local contract addresses from persistent deployment records.

## Future Enhancements (in rough order of effort)

1. **Pin the report to IPFS.** Upload `report_json` (web3.storage or Pinata) and pass the CID as
   `uri` in `saveInsight`. Then show a "Verify" button that fetches the URI, hashes it client-side
   with `viem`'s `keccak256`, and compares with the stored hash.
2. **Token balances.** Add ERC-20 balances to the snapshot (Etherscan `tokentx`, or multicall via
   viem) and feed them to the prompt. The AI gets much more interesting with tokens in view.
3. **Approvals scanner.** Parse `approve`/`setApprovalForAll` events and list live allowances; let
   the AI rank which to revoke; add a "Revoke" button that sends `approve(spender, 0)`.
4. **Events over polling.** Subscribe to `InsightSaved` with `useWatchContractEvent` instead of
   invalidating queries after the receipt.
5. **Streaming.** Switch the AI endpoint to stream Claude's output (SSE) and render the summary
   as it arrives.
6. **Tests for the Claude path.** Mock `AsyncAnthropic.messages.create` to return a fake
   `tool_use` block and assert `analyze_with_claude` validates it.
7. **Deploy it.** Dashboard → Firebase Hosting (`npm run build`, serve `dist/`); AI service →
   Cloud Run / Fly.io; contract → Sepolia (already covered).

## Security notes worth saying out loud in an interview

- The service is read-only; the private key stays in the wallet. Never move signing server-side
  for a user-facing app.
- `DEPLOYER_PRIVATE_KEY` is for a throwaway testnet account. The repo ignores `.env`.
- The contract lets any address write to _its own_ list only (`msg.sender`), so there is nothing
  to permission.
- Prompt-injection surface: transaction data (e.g. token names, method names) reaches the LLM.
  The system prompt tells the model to describe, not act, and the model has no tools except the
  typed `report_insight` schema — it cannot do anything with injected text except put words in
  the report.

### Security status

Wallet Insights is a development and portfolio project, not a production-ready financial application.

The latest recorded dashboard production-dependency audit (December 2026) reported **36 unresolved findings: 30 high and 6 moderate**. These are predominantly associated with transitive wallet-ecosystem dependencies.

The project retains compatible dependency updates, while further remediation and security validation are planned before production deployment.

See [SECURITY.md](SECURITY.md) for affected dependency families, current limitations, and production-readiness requirements.
