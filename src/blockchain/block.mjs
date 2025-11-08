import crypto from 'crypto';

class Block {
    constructor(index, timestamp, transactions, previousHash = '') {
        this.index = index;
        this.timestamp = timestamp;
        this.transactions = transactions;
        this.previousHash = previousHash;
        this.nonce = 0;
        this.hash = this.calculateHash();
        this.difficulty = 4;
    }

    calculateHash() {
        const data =
            this.index +
            this.timestamp +
            JSON.stringify(this.transactions) +
            this.previousHash +
            this.nonce;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    mineBlock(difficulty) {
        const target = '0'.repeat(difficulty);
        const start = Date.now();

        while (!this.hash.startsWith(target)) {
            this.nonce++;
            this.hash = this.calculateHash();
        }

        const end = Date.now();
        console.log(`Proof of work: ${this.hash} at nonce ${this.nonce}`);
        console.log(`Time taken: ${(end - start) / 1000} seconds`);
    }
}

export default Block;
