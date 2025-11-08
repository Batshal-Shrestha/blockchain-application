import fs from 'fs';
import path from 'path';

import Block from './block.mjs';
import Transaction from './transaction.mjs';

// Persist the blockchain alongside the other practical artefacts inside datastore/
const DEFAULT_CHAIN_PATH = path.resolve(process.cwd(), 'datastore', 'blockchain.json');

class Blockchain {
    constructor(chainFilePath = DEFAULT_CHAIN_PATH) {
        this.chainFilePath = chainFilePath;
        this.chain = [];
        this.difficulty = 4;
        this.loadFromFile();
    }

    createGenesisBlock() {
        return new Block(0, new Date().toISOString(), [], '0');
    }

    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }

    addBlock(newBlock) {
        const latest = this.getLatestBlock();
        newBlock.previousHash = latest ? latest.hash : '0';
        newBlock.index = latest ? latest.index + 1 : 1;
        newBlock.difficulty = newBlock.difficulty ?? this.difficulty;
        newBlock.mineBlock(newBlock.difficulty);
        this.chain.push(newBlock);
        this.saveToFile();
    }

    isValidChain() {
        if (this.chain.length === 0) {
            return true;
        }

        for (let i = 1; i < this.chain.length; i += 1) {
            const current = this.chain[i];
            const previous = this.chain[i - 1];

            if (current.hash !== current.calculateHash()) {
                return false;
            }

            if (current.previousHash !== previous.hash) {
                return false;
            }
        }

        return true;
    }

    saveToFile() {
        const directory = path.dirname(this.chainFilePath);
        if (!fs.existsSync(directory)) {
            fs.mkdirSync(directory, { recursive: true });
        }
        const serialisable = this.chain.map((block) => ({
            index: block.index,
            timestamp: block.timestamp,
            transactions: block.transactions,
            previousHash: block.previousHash,
            nonce: block.nonce,
            hash: block.hash,
            difficulty: block.difficulty,
        }));
        fs.writeFileSync(this.chainFilePath, JSON.stringify(serialisable, null, 2));
    }

    loadFromFile() {
        if (fs.existsSync(this.chainFilePath)) {
            const fileContent = fs.readFileSync(this.chainFilePath, 'utf8');
            const parsed = JSON.parse(fileContent);
            this.chain = parsed.map((blockData) => {
                const transactions = (blockData.transactions || []).map(
                    (tx) => new Transaction(tx.filename, tx.fileHash, tx.signature, tx.timestamp),
                );
                const block = new Block(
                    blockData.index,
                    blockData.timestamp,
                    transactions,
                    blockData.previousHash,
                );
                block.nonce = blockData.nonce ?? 0;
                block.hash = blockData.hash ?? block.calculateHash();
                block.difficulty = blockData.difficulty ?? this.difficulty;
                return block;
            });
        } else {
            this.chain = [this.createGenesisBlock()];
            this.saveToFile();
        }
    }

    getBlockByHash(hash) {
        return this.chain.find((block) => block.hash === hash) || null;
    }

    getTransactionByHash(hash) {
        for (const block of this.chain) {
            const transaction = (block.transactions || []).find((tx) => tx.fileHash === hash);
            if (transaction) {
                return { block, transaction };
            }
        }
        return null;
    }
}

export default Blockchain;