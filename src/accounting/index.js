#!/usr/bin/env node

const readline = require('node:readline/promises');
const { stdin: input, stdout: output } = require('node:process');

const OP_TOTAL = 'TOTAL ';
const OP_CREDIT = 'CREDIT';
const OP_DEBIT = 'DEBIT ';
const DATA_READ = 'READ';
const DATA_WRITE = 'WRITE';

let storageBalance = 1000.0;

function formatAmount(amount) {
  return Number(amount).toFixed(2);
}

function dataProgram(passedOperation, balance) {
  if (passedOperation === DATA_READ) {
    return storageBalance;
  }

  if (passedOperation === DATA_WRITE) {
    storageBalance = Number(balance);
    return storageBalance;
  }

  return storageBalance;
}

async function operations(passedOperation, io) {
  const operationType = passedOperation;

  if (operationType === OP_TOTAL) {
    const finalBalance = dataProgram(DATA_READ, 0);
    console.log(`Current balance: ${formatAmount(finalBalance)}`);
    return;
  }

  if (operationType === OP_CREDIT) {
    const amountRaw = await io.question('Enter credit amount: ');
    const amount = Number(amountRaw);

    if (Number.isNaN(amount)) {
      console.log('Invalid amount. Please enter a numeric value.');
      return;
    }

    let finalBalance = dataProgram(DATA_READ, 0);
    finalBalance += amount;
    dataProgram(DATA_WRITE, finalBalance);
    console.log(`Amount credited. New balance: ${formatAmount(finalBalance)}`);
    return;
  }

  if (operationType === OP_DEBIT) {
    const amountRaw = await io.question('Enter debit amount: ');
    const amount = Number(amountRaw);

    if (Number.isNaN(amount)) {
      console.log('Invalid amount. Please enter a numeric value.');
      return;
    }

    let finalBalance = dataProgram(DATA_READ, 0);
    if (finalBalance >= amount) {
      finalBalance -= amount;
      dataProgram(DATA_WRITE, finalBalance);
      console.log(`Amount debited. New balance: ${formatAmount(finalBalance)}`);
    } else {
      console.log('Insufficient funds for this debit.');
    }
  }
}

async function runMainProgram(io) {
  let continueFlag = 'YES';

  while (continueFlag !== 'NO') {
    console.log('--------------------------------');
    console.log('Account Management System');
    console.log('1. View Balance');
    console.log('2. Credit Account');
    console.log('3. Debit Account');
    console.log('4. Exit');
    console.log('--------------------------------');

    const userChoiceRaw = await io.question('Enter your choice (1-4): ');
    const userChoice = Number(userChoiceRaw);

    switch (userChoice) {
      case 1:
        await operations(OP_TOTAL, io);
        break;
      case 2:
        await operations(OP_CREDIT, io);
        break;
      case 3:
        await operations(OP_DEBIT, io);
        break;
      case 4:
        continueFlag = 'NO';
        break;
      default:
        console.log('Invalid choice, please select 1-4.');
        break;
    }
  }

  console.log('Exiting the program. Goodbye!');
}

async function mainProgram() {
  const io = readline.createInterface({ input, output });

  try {
    await runMainProgram(io);
  } finally {
    io.close();
  }
}

function resetStorageBalance() {
  storageBalance = 1000.0;
}

if (require.main === module) {
  mainProgram().catch((error) => {
    console.error('Application error:', error);
    process.exitCode = 1;
  });
}

module.exports = {
  DATA_READ,
  DATA_WRITE,
  OP_CREDIT,
  OP_DEBIT,
  OP_TOTAL,
  dataProgram,
  formatAmount,
  mainProgram,
  operations,
  resetStorageBalance,
  runMainProgram,
};
