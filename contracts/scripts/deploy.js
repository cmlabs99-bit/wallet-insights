// Deploys InsightRegistry and writes the address + ABI where the dashboard and
// AI service can pick them up (../shared/InsightRegistry.json).
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    const network = await hre.ethers.provider.getNetwork();
    console.log(
        `Deploying with ${deployer.address} on ${hre.network.name} (chainId ${network.chainId})`,
    );

    // On the local chain, burn a few nonces first so the contract doesn't land on
    // 0x5FbDB…, the well-known first-deploy address that wallets flag as malicious.
    if (hre.network.name === "localhost") {
        const burn = 5 + Math.floor(Math.random() * 20);
        for (let i = 0; i < burn; i++) {
            await (
                await deployer.sendTransaction({
                    to: deployer.address,
                    value: 0,
                })
            ).wait();
        }
    }

    const Registry = await hre.ethers.getContractFactory("InsightRegistry");
    const registry = await Registry.deploy();
    await registry.waitForDeployment();
    const address = await registry.getAddress();
    console.log(`InsightRegistry deployed to ${address}`);

    // Export the contract ABI and deployment configuration.
    const artifact = await hre.artifacts.readArtifact("InsightRegistry");
    const rootDir = path.join(__dirname, "..", "..");
    const sharedFile = path.join(rootDir, "shared", "InsightRegistry.json");

    if (hre.network.name === "localhost" || network.chainId === 31337n) {
        // Local addresses are temporary and must not be committed.
        const envFile = path.join(rootDir, "dashboard", ".env.local");
        const key = "VITE_LOCAL_REGISTRY_ADDRESS";

        const contents = fs.existsSync(envFile)
            ? fs.readFileSync(envFile, "utf8")
            : "";

        // Preserve unrelated local environment settings.
        const lines = contents
            .split(/\r?\n/)
            .filter((line) => !line.startsWith(`${key}=`));

        lines.push(`${key}=${address}`);

        fs.writeFileSync(envFile, lines.filter(Boolean).join("\n") + "\n");

        console.log(`Updated local registry address in ${envFile}`);
    } else {
        // Persistent testnet/mainnet deployments are recorded in Git.
        fs.mkdirSync(path.dirname(sharedFile), { recursive: true });

        const existing = fs.existsSync(sharedFile)
            ? JSON.parse(fs.readFileSync(sharedFile, "utf8"))
            : {};

        const addresses = {
            ...(existing.addresses || {}),
            [String(network.chainId)]: address,
        };

        fs.writeFileSync(
            sharedFile,
            JSON.stringify({ abi: artifact.abi, addresses }, null, 2) + "\n",
        );

        console.log(`Updated ${sharedFile}`);
    }
}

main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
});
