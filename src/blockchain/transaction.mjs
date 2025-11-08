import fs from 'fs';
import crypto from 'crypto';

class Transaction {
    constructor(filename, fileHash, signature, timestamp = new Date().toISOString()) {
        this.filename = filename;
        this.fileHash = fileHash;
        this.signature = signature;
        this.timestamp = timestamp;
    }

    static fromFile(filename, privateKeyPath) {
        const fileData = fs.readFileSync(filename);
        const fileHash = crypto.createHash('sha256').update(fileData).digest('hex');

        const privateKey = fs.readFileSync(privateKeyPath, 'utf8');
        const signer = crypto.createSign('SHA256');
        signer.update(fileData);
        signer.end();
        const signature = signer.sign(privateKey, 'base64');

        return new Transaction(filename, fileHash, signature);
    }

    verifySignature(publicKeyPath) {
        const publicKey = fs.readFileSync(publicKeyPath, 'utf8');
        const fileData = fs.readFileSync(this.filename);
        const verifier = crypto.createVerify('SHA256');
        verifier.update(fileData);
        verifier.end();
        return verifier.verify(publicKey, this.signature, 'base64');
    }
}

export default Transaction;