# My Blockchain CLI

Simple blockchain command-line application built for the COMP2028 cryptography assessment. It stores weekly practical artefacts inside `src/datastore/blockchain.json`, mines proof-of-work blocks, and signs or verifies submitted files.

## Requirements

- Node.js 18 or newer (`node --version`)
- Private/public key pair placed in `src/keys/`
- Practical files stored in `src/datastore/`

Install dependencies once:

```powershell
npm install
```

## Running the CLI

Execute any command via the npm script:

```powershell
npm run cli -- <command> [options]
```

Or call Node directly:

```powershell
node src/app.mjs <command> [options]
```

### Command reference

- `sign <privateKeyPath> <file>` – create `<file>.sig` alongside the document.
- `mine <privateKeyPath> <file...> [--difficulty=<n>]` – mine a new block from one or more files (default difficulty 4).
- `validate` – recompute hashes and confirm the blockchain’s integrity.
- `block <hash>` – print details of a block matching the supplied hash.
- `transaction <fileHash>` – locate the block/transaction using the file hash.
- `validateSignature <certPath> <file> [signaturePath]` – verify an existing signature against a certificate.

Outputs mirror the assessment examples, including proof-of-work summaries and validation banners.

## Managing blockchain data

The full chain lives at `src/datastore/blockchain.json`. Remove or back up this file if you need to restart from the genesis block; the next mining operation will recreate it automatically.

## Troubleshooting

- **Missing file/private key**: ensure the paths are relative to the `src/` directory or provide absolute paths.
- **Invalid signature**: confirm the certificate matches the private key used to sign the file.
- **Hash not found**: run `node src/app.mjs validate` to list block hashes, or inspect `blockchain.json` directly.
