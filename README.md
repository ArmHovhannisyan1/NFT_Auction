# SVG Mint

A Sepolia marketplace for minting SVG NFTs and trading them through one-minute auctions using test USDCM. The homepage includes a tester guide and a mock-token claim button.

## Deploy the Sepolia demo

Host the `frontend` project on Vercel. Use an always-on Linux server for rindexer and its GraphQL API, with PostgreSQL on the same server. The existing Sepolia contracts stay in place.

### 1. Prepare the server

Use a Linux VPS with SSH key access, Docker Compose, and rindexer. The local configuration was prepared with rindexer 0.43.4. Give a DNS name such as `indexer.example.com` to the VPS and install Caddy for HTTPS. Allow inbound SSH and HTTPS, plus HTTP for certificate setup. Keep ports 5440, 3001, and 8080 closed to the internet.

Put the repository's `indexer` directory on the server. Create a private `indexer/.env` using fresh credentials. Keep it out of Git and restrict it to the service account. For example:

```dotenv
POSTGRES_USER=nftauction
POSTGRES_PASSWORD=REPLACE_WITH_RANDOM_PASSWORD
POSTGRES_DB=nftauction
DATABASE_URL=postgresql://nftauction:REPLACE_WITH_RANDOM_PASSWORD@127.0.0.1:5440/nftauction
SEPOLIA_RPC_URL=REPLACE_WITH_YOUR_NEW_SEPOLIA_RPC_URL
```

Use a URL-safe password, or percent-encode it in `DATABASE_URL`. Rotate the old Alchemy credential because it previously appeared in Git. The server configuration reads its replacement from `SEPOLIA_RPC_URL`. No wallet signing key is needed on the server.

### 2. Start PostgreSQL and rindexer

Run these from the server's `indexer` directory:

```sh
docker compose config --quiet
docker compose up -d
rindexer start all --port 3001
```

The indexed range starts at the configured `start_block` and runs without a fixed `end_block`. Verify the start block against the marketplace deployment block if you want its complete event history. Check rindexer's output and query GraphQL locally before exposing the HTTPS endpoint:

```sh
curl --fail-with-body http://127.0.0.1:3001/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ allMarketplaceNftIsListeds(first: 1) { nodes { nftContract tokenId } } }"}'
```

Check the response for a `data` field and any GraphQL errors. After the manual check, run the same rindexer command as a dedicated, supervised service with this directory as its working directory. Configure it to start after Docker and restart on failure. PostgreSQL data persists in the `postgres_data` volume.

### 3. Put HTTPS and authentication in front of GraphQL

Generate a separate proxy password and its hash with `caddy hash-password`. Put only the hash in the Caddyfile:

```caddyfile
indexer.example.com {
    @graphql {
        path /graphql
        method POST
    }
    handle @graphql {
        basic_auth {
            marketplace REPLACE_WITH_PASSWORD_HASH
        }
        reverse_proxy 127.0.0.1:3001
    }
    respond 404
}
```

Validate your Caddy configuration before reloading it. Confirm an unauthenticated HTTPS POST receives `401` and an authenticated POST returns listing data. Keep the original password for the Next.js server setting in the next step.

### 4. Deploy Next.js

Import the repository into Vercel and set its root directory to `frontend`. Set these environment variables for the deployment you will test:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_PROJECT_ID` | The WalletConnect project ID from your frontend setup |
| `GRAPHQL_API_URL` | `https://indexer.example.com/graphql` |
| `GRAPHQL_BASIC_AUTH` | `marketplace:<original proxy password>`, saved as a server-side secret |

Use the Next.js preset. Verify the intended deployment before sharing its URL. The frontend needs the GraphQL credentials only. Database credentials and the indexer's RPC URL stay on the VPS.

### 5. Verify it as a tester

With your local stack offline, open the deployed site. Use a Sepolia wallet to mint and list a new NFT. From another wallet, find the listing in the public catalog, claim test USDCM, approve and bid above the starting price, then finalize after the deadline. Verify the winner owns the NFT and the seller received the winning bid. Check a separate unbid listing's cancellation path.
