# Student Account COBOL Modules Documentation

## Overview

This document explains the COBOL modules in this project and how they work together to manage a student account balance.

The flow is:
1. `MainProgram` presents the menu and captures user intent.
2. `Operations` executes account actions (view, credit, debit).
3. `DataProgram` stores and returns the current account balance.

---

## COBOL Files and Purpose

### src/cobol/main.cob

**Program ID:** `MainProgram`

**Purpose:**
- Serves as the interactive entry point for the account system.
- Displays menu options repeatedly until the user exits.
- Routes user choices to the operations module.

**Key logic/functions:**
- Uses a loop controlled by `CONTINUE-FLAG` (`YES`/`NO`).
- Accepts numeric menu input (`USER-CHOICE`).
- Dispatches operation codes to `Operations`:
  - `TOTAL ` for balance inquiry
  - `CREDIT` for adding funds
  - `DEBIT ` for subtracting funds
- Handles invalid menu choices with a validation message.

---

### src/cobol/operations.cob

**Program ID:** `Operations`

**Purpose:**
- Implements account transaction logic.
- Coordinates reads/writes of account balance through `DataProgram`.

**Key logic/functions:**
- Accepts an operation code (`PASSED-OPERATION`) from caller.
- For `TOTAL `:
  - Calls `DataProgram` with `READ` to fetch current balance.
  - Displays the balance.
- For `CREDIT`:
  - Accepts credit amount from user.
  - Reads current balance.
  - Adds amount and writes updated balance back.
  - Displays the new balance.
- For `DEBIT `:
  - Accepts debit amount from user.
  - Reads current balance.
  - Checks if funds are sufficient before subtraction.
  - Writes updated balance only when allowed.
  - Displays an insufficient-funds message when debit exceeds balance.

---

### src/cobol/data.cob

**Program ID:** `DataProgram`

**Purpose:**
- Acts as the balance storage layer for the account.
- Encapsulates read/write access to account balance state.

**Key logic/functions:**
- Maintains `STORAGE-BALANCE` in working storage (initial value `1000.00`).
- Accepts operation mode via linkage (`PASSED-OPERATION`):
  - `READ` returns stored balance to caller.
  - `WRITE` updates stored balance from caller.
- Returns control with `GOBACK`.

---

## Student Account Business Rules

1. **Single account balance model**
- The system currently tracks one in-memory balance value shared across operations.
- No student ID segmentation exists in this version.

2. **Initial balance default**
- Balance starts at `1000.00` from `DataProgram` storage.

3. **Operation-code contract**
- Operation codes are fixed-width (`PIC X(6)`) and must match exact values:
  - `TOTAL ` (trailing space)
  - `CREDIT`
  - `DEBIT ` (trailing space)
  - `READ`
  - `WRITE`

4. **Credit behavior**
- Credit amount is added directly to balance.
- Updated balance is persisted through `WRITE`.

5. **Debit behavior and protection**
- Debit executes only when `balance >= amount`.
- If not enough funds, no update is written and user is notified.

6. **Persistence scope**
- Balance is held in program memory (working storage) during runtime.
- No file/database persistence is implemented.

7. **Input validation limits**
- Menu invalid choices are handled.
- Amount fields are numeric, but there is no explicit rule preventing `0` or negative-equivalent misuse in current logic.

---

## Notes for Modernization

- Introduce student-level account records (student ID + balance).
- Add stronger validation for transaction amounts (greater than zero).
- Add persistent storage (file or database).
- Add transaction audit logging for traceability.

---

## Sequence Diagram (Data Flow)

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Main as MainProgram
  participant Ops as Operations
  participant Data as DataProgram

  loop Menu loop (until Exit)
    Main->>User: Display menu (1 View, 2 Credit, 3 Debit, 4 Exit)
    User->>Main: Enter USER-CHOICE

    alt Choice = 1 (View Balance)
      Main->>Ops: CALL Operations("TOTAL ")
      Ops->>Data: CALL DataProgram("READ", FINAL-BALANCE)
      Data-->>Ops: Return BALANCE
      Ops-->>Main: Display current balance

    else Choice = 2 (Credit Account)
      Main->>Ops: CALL Operations("CREDIT")
      Ops->>User: Prompt credit amount
      User->>Ops: Enter AMOUNT
      Ops->>Data: CALL DataProgram("READ", FINAL-BALANCE)
      Data-->>Ops: Return BALANCE
      Ops->>Ops: FINAL-BALANCE = FINAL-BALANCE + AMOUNT
      Ops->>Data: CALL DataProgram("WRITE", FINAL-BALANCE)
      Data-->>Ops: Persist updated balance
      Ops-->>Main: Display new balance

    else Choice = 3 (Debit Account)
      Main->>Ops: CALL Operations("DEBIT ")
      Ops->>User: Prompt debit amount
      User->>Ops: Enter AMOUNT
      Ops->>Data: CALL DataProgram("READ", FINAL-BALANCE)
      Data-->>Ops: Return BALANCE

      alt Sufficient funds (BALANCE >= AMOUNT)
        Ops->>Ops: FINAL-BALANCE = FINAL-BALANCE - AMOUNT
        Ops->>Data: CALL DataProgram("WRITE", FINAL-BALANCE)
        Data-->>Ops: Persist updated balance
        Ops-->>Main: Display new balance
      else Insufficient funds
        Ops-->>Main: Display insufficient funds message
      end

    else Choice = 4 (Exit)
      Main->>Main: CONTINUE-FLAG = "NO"
      Main-->>User: Display goodbye message

    else Invalid choice
      Main-->>User: Display validation error
    end
  end
```
