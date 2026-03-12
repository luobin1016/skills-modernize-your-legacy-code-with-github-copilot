const {
  OP_TOTAL,
  OP_CREDIT,
  OP_DEBIT,
  operations,
  runMainProgram,
  resetStorageBalance,
} = require('../index');

function createMockIo(answers = []) {
  let index = 0;
  return {
    question: jest.fn(async (prompt) => {
      if (index >= answers.length) {
        throw new Error(`No mock answer provided for prompt: ${prompt}`);
      }
      const value = answers[index];
      index += 1;
      return value;
    }),
  };
}

function getLoggedLines(logSpy) {
  return logSpy.mock.calls.map((args) => args.join(' '));
}

describe('COBOL parity test plan for Node accounting app', () => {
  let logSpy;

  beforeEach(() => {
    resetStorageBalance();
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('TC-001: startup displays menu options and prompt', async () => {
    const io = createMockIo(['4']);

    await runMainProgram(io);

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Account Management System');
    expect(lines).toContain('1. View Balance');
    expect(lines).toContain('2. Credit Account');
    expect(lines).toContain('3. Debit Account');
    expect(lines).toContain('4. Exit');
    expect(io.question).toHaveBeenCalledWith('Enter your choice (1-4): ');
  });

  test('TC-002: invalid menu choice is handled and loop continues', async () => {
    const io = createMockIo(['0', '4']);

    await runMainProgram(io);

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Invalid choice, please select 1-4.');
    expect(io.question).toHaveBeenCalledTimes(2);
  });

  test('TC-003: exit flow stops loop and prints goodbye message', async () => {
    const io = createMockIo(['4']);

    await runMainProgram(io);

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Exiting the program. Goodbye!');
    expect(io.question).toHaveBeenCalledTimes(1);
  });

  test('TC-004: initial balance default is 1000.00', async () => {
    const io = createMockIo();

    await operations(OP_TOTAL, io);

    expect(getLoggedLines(logSpy)).toContain('Current balance: 1000.00');
  });

  test('TC-005: credit updates balance correctly', async () => {
    await operations(OP_CREDIT, createMockIo(['200.00']));
    await operations(OP_TOTAL, createMockIo());

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Amount credited. New balance: 1200.00');
    expect(lines).toContain('Current balance: 1200.00');
  });

  test('TC-006: debit updates balance when funds are sufficient', async () => {
    await operations(OP_DEBIT, createMockIo(['300.00']));
    await operations(OP_TOTAL, createMockIo());

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Amount debited. New balance: 700.00');
    expect(lines).toContain('Current balance: 700.00');
  });

  test('TC-007: debit is rejected when funds are insufficient', async () => {
    await operations(OP_DEBIT, createMockIo(['1200.00']));
    await operations(OP_TOTAL, createMockIo());

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Insufficient funds for this debit.');
    expect(lines).toContain('Current balance: 1000.00');
  });

  test('TC-008: balance persists across multiple operations in same run', async () => {
    const io = createMockIo(['2', '150.00', '3', '50.00', '1', '4']);

    await runMainProgram(io);

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Amount credited. New balance: 1150.00');
    expect(lines).toContain('Amount debited. New balance: 1100.00');
    expect(lines).toContain('Current balance: 1100.00');
  });

  test('TC-009: balance is reset in a new application session', async () => {
    await operations(OP_CREDIT, createMockIo(['150.00']));
    expect(getLoggedLines(logSpy)).toContain('Amount credited. New balance: 1150.00');

    jest.resetModules();
    const freshModule = require('../index');
    const freshLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    await freshModule.operations(freshModule.OP_TOTAL, createMockIo());

    expect(getLoggedLines(freshLogSpy)).toContain('Current balance: 1000.00');
  });

  test('TC-010: credit amount zero keeps balance unchanged', async () => {
    await operations(OP_CREDIT, createMockIo(['0.00']));
    await operations(OP_TOTAL, createMockIo());

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Amount credited. New balance: 1000.00');
    expect(lines).toContain('Current balance: 1000.00');
  });

  test('TC-011: debit amount equal to current balance is allowed', async () => {
    await operations(OP_DEBIT, createMockIo(['1000.00']));
    await operations(OP_TOTAL, createMockIo());

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Amount debited. New balance: 0.00');
    expect(lines).toContain('Current balance: 0.00');
  });

  test('TC-012: menu choice routes to matching operation flows', async () => {
    const io = createMockIo(['1', '2', '10.00', '3', '5.00', '4']);

    await runMainProgram(io);

    const lines = getLoggedLines(logSpy);
    const prompts = io.question.mock.calls.map(([prompt]) => prompt);

    expect(lines).toContain('Current balance: 1000.00');
    expect(lines).toContain('Amount credited. New balance: 1010.00');
    expect(lines).toContain('Amount debited. New balance: 1005.00');
    expect(prompts).toContain('Enter credit amount: ');
    expect(prompts).toContain('Enter debit amount: ');
  });

  test('TC-013: decimal amounts are handled to two decimal places', async () => {
    await operations(OP_CREDIT, createMockIo(['25.75']));
    await operations(OP_DEBIT, createMockIo(['10.25']));
    await operations(OP_TOTAL, createMockIo());

    const lines = getLoggedLines(logSpy);
    expect(lines).toContain('Current balance: 1015.50');
  });

  test('TC-014: menu loop continues after non-exit operations', async () => {
    const io = createMockIo(['1', '4']);

    await runMainProgram(io);

    const lines = getLoggedLines(logSpy);
    const menuRenderCount = lines.filter(
      (line) => line === 'Account Management System'
    ).length;

    expect(menuRenderCount).toBe(2);
    expect(io.question).toHaveBeenCalledTimes(2);
  });
});
