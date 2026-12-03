import registry from "../../shared/InsightRegistry.json";

export const insightRegistryAbi = registry.abi;

const addresses = registry.addresses as Record<string, `0x${string}`>;

const localRegistryAddress = import.meta.env.VITE_LOCAL_REGISTRY_ADDRESS;

function isAddress(value: unknown): value is `0x${string}` {
    return typeof value === "string" && /^0x[a-fA-F0-9]{40}$/.test(value);
}

export function registryAddress(
    chainId: number | undefined,
): `0x${string}` | undefined {
    if (!chainId) return undefined;

    // Hardhat uses an environment-specific deployment address.
    // Never fall back to an old address from the shared JSON.
    if (chainId === 31337) {
        return isAddress(localRegistryAddress)
            ? localRegistryAddress
            : undefined;
    }

    return addresses[String(chainId)];
}
