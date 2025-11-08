import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import chalk from 'chalk';

import Blockchain from './blockchain/blockchain.mjs';
import Block from './blockchain/block.mjs';
import Transaction from './blockchain/transaction.mjs';

const [, , command, ...rawArgs] = process.argv;
const blockchain = new Blockchain();

const banner = (title) => {
	const row = '#'.repeat(70);
	console.log(chalk.cyan(row));
	console.log(chalk.bold.white(title));
	console.log(chalk.cyan(row));
};

const deriveSignaturePath = (filePath) => {
	const parsed = path.parse(filePath);
	return path.join(parsed.dir, `${parsed.name}.sig`);
};

const printUsage = () => {
	console.log(chalk.yellow('Available commands:'));
	console.log(chalk.gray('  sign <privateKeyPath> <file>'));
	console.log(chalk.gray('  mine <privateKeyPath> <file...> [--difficulty=<n>]'));
	console.log(chalk.gray('  validate'));
	console.log(chalk.gray('  block <hash>'));
	console.log(chalk.gray('  transaction <fileHash>'));
	console.log(chalk.gray('  validateSignature <certPath> <file> [signaturePath]'));
};

const parseMineArgs = (args) => {
	let difficulty = blockchain.difficulty ?? 4;
	const files = [];

	args.forEach((arg) => {
		if (arg.startsWith('--difficulty=')) {
			const value = Number(arg.split('=')[1]);
			if (!Number.isNaN(value) && value > 0) {
				difficulty = value;
			}
		} else {
			files.push(arg);
		}
	});

	return { difficulty, files };
};

const ensureFilesExist = (filePaths) => {
	filePaths.forEach((filePath) => {
		if (!fs.existsSync(filePath)) {
			throw new Error(`File not found: ${filePath}`);
		}
	});
};

try {
	switch (command) {
		case 'sign': {
			const [privateKeyPath, filePath] = rawArgs;
			if (!privateKeyPath || !filePath) {
				printUsage();
				break;
			}

			ensureFilesExist([privateKeyPath, filePath]);
			const tx = Transaction.fromFile(filePath, privateKeyPath);
			const signaturePath = deriveSignaturePath(filePath);
			fs.writeFileSync(signaturePath, tx.signature, 'utf8');
			banner('Signature Created');
			console.log(chalk.green(`File ${filePath} signed, and a signature file ${signaturePath} created`));
			break;
		}

		case 'mine': {
			const [privateKeyPath, ...rest] = rawArgs;
			if (!privateKeyPath) {
				printUsage();
				break;
			}

			const { difficulty, files } = parseMineArgs(rest);
			if (files.length === 0) {
				console.log('Provide at least one file to include in the block.');
				break;
			}

			ensureFilesExist([privateKeyPath, ...files]);

			const transactions = files.map((file) => Transaction.fromFile(file, privateKeyPath));
			const previousHash = blockchain.getLatestBlock()?.hash ?? '0';
			const block = new Block(blockchain.chain.length, new Date().toISOString(), transactions, previousHash);
			block.difficulty = difficulty;

			banner(`Mining Block ${block.index} with difficulty ${difficulty}`);
			blockchain.addBlock(block);
			banner(`Block ${block.index} Mined`);
			console.log(chalk.green(`Proof of work: ${block.hash}`));
			console.log(chalk.green(`Nonce: ${block.nonce}`));
			console.log(chalk.green(`Difficulty: ${block.difficulty}`));
			console.log(chalk.green(`Transactions: ${block.transactions.length}`));
			break;
		}

		case 'validate': {
			const isValid = blockchain.isValidChain();
			banner('Blockchain Validation');
			blockchain.chain.forEach((block, idx) => {
				const recalculated = block.calculateHash();
				const ok = block.hash === recalculated;
				const line = `Block ${idx}: ${block.hash} ${ok ? 'valid' : 'INVALID'}`;
				console.log(ok ? chalk.green(line) : chalk.red(line));
			});
			console.log(isValid ? chalk.green('Blockchain is valid') : chalk.red('Blockchain is NOT valid'));
			break;
		}

		case 'block': {
			const [hash] = rawArgs;
			if (!hash) {
				printUsage();
				break;
			}

			const block = blockchain.getBlockByHash(hash);
			if (!block) {
				console.log(chalk.red(`No block found for hash ${hash}`));
				break;
			}

			banner(`Block ${block.index}`);
			console.log(`Hash: ${block.hash}`);
			console.log(`Previous hash: ${block.previousHash}`);
			console.log(`Timestamp: ${block.timestamp}`);
			console.log(`Difficulty: ${block.difficulty}`);
			console.log(`Nonce: ${block.nonce}`);
			console.log(`Transactions: ${block.transactions.length}`);
			block.transactions.forEach((tx, idx) => {
				console.log(`  Transaction ${idx + 1}:`);
				console.log(`    filename: ${tx.filename}`);
				console.log(`    hash: ${tx.fileHash}`);
				console.log(`    signature: ${tx.signature}`);
				console.log(`    timestamp: ${tx.timestamp}`);
			});
			break;
		}

		case 'transaction': {
			const [hash] = rawArgs;
			if (!hash) {
				printUsage();
				break;
			}

			const result = blockchain.getTransactionByHash(hash);
			if (!result) {
				console.log(chalk.red(`No transaction found for hash ${hash}`));
				break;
			}

			const { block, transaction } = result;
			banner('Transaction Details');
			console.log(`Block: ${block.hash}`);
			console.log(`Filename: ${transaction.filename}`);
			console.log(`Hash: ${transaction.fileHash}`);
			console.log(`Signature: ${transaction.signature}`);
			console.log(`Timestamp: ${transaction.timestamp}`);
			console.log('Use validateSignature to verify against a certificate.');
			break;
		}

		case 'validateSignature': {
			const [certPath, filePath, signaturePathOverride] = rawArgs;
			if (!certPath || !filePath) {
				printUsage();
				break;
			}

			const signaturePath = signaturePathOverride ?? deriveSignaturePath(filePath);
			ensureFilesExist([certPath, filePath, signaturePath]);

			const publicKey = fs.readFileSync(certPath, 'utf8');
			const signature = fs.readFileSync(signaturePath, 'utf8');
			const fileBuffer = fs.readFileSync(filePath);
			const verifier = crypto.createVerify('SHA256');
			verifier.update(fileBuffer);
			verifier.end();
			const isValid = verifier.verify(publicKey, signature, 'base64');

			banner('Signature Validation');
			console.log(`File: ${filePath}`);
			console.log(`Signature file: ${signaturePath}`);
			console.log(isValid ? chalk.green('Result: Valid signature') : chalk.red('Result: Invalid signature'));
			break;
		}

		case undefined:
			printUsage();
			break;

		default:
			console.log(chalk.red(`Unknown command: ${command}`));
			printUsage();
	}
} catch (error) {
	console.error(chalk.red('Error:'), chalk.red(error.message));
}