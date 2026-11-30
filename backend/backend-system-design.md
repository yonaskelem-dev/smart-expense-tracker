# Backend System Design

## Smart Expense & Bill-Splitting Tracker

> This document describes the backend architecture, database design,
> folder structure, API contract, financial rules, security
> requirements, and implementation order. It is intended as a project
> handoff document and can be shared with another AI assistant or
> developer.

## 1. Project overview

The Smart Expense & Bill-Splitting Tracker helps users manage expenses
shared with other people.

Users can: - Register and log in. - Create expense groups and manage
group members. - Record expenses paid by a group member. - Split
expenses equally, by exact amounts, or by percentages. - View each
member's net balance. - Generate simplified settlement suggestions. -
Record repayments. - Search and filter expenses.

The application records financial obligations. It does not transfer
money through banks or payment providers.

## 2. Technology stack

-   Python
-   FastAPI
-   PostgreSQL
-   SQLAlchemy 2.x
-   Pydantic
-   Alembic
-   JWT access tokens
-   Password hashing with a suitable modern password-hashing library
-   `Decimal` / PostgreSQL `NUMERIC` for money

Use current SQLAlchemy 2.x patterns. Keep the backend as a modular
monolith: one FastAPI application and one PostgreSQL database, separated
into clear modules.

## 3. Backend folder structure

``` text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── database.py
│   ├── dependencies.py
│   ├── models/
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── group.py
│   │   ├── group_member.py
│   │   ├── expense.py
│   │   ├── expense_split.py
│   │   └── settlement.py
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── group.py
│   │   ├── expense.py
│   │   ├── balance.py
│   │   └── settlement.py
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── users.py
│   │   ├── groups.py
│   │   ├── expenses.py
│   │   ├── balances.py
│   │   └── settlements.py
│   ├── services/
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── group_service.py
│   │   ├── expense_service.py
│   │   ├── balance_service.py
│   │   └── settlement_service.py
    ├── repositories/
│   ├──   __init__.py
│   ├──   user_repository.py
│   ├──   group_repository.py
│   ├──   expense_repository.py
│   ├──   balance_repository.py
│   └──   settlement_repository.py  
│   └── core/
│       ├── __init__.py
│       ├── config.py
│       └── security.py
├── alembic/
│   └── versions/
├── .env
├── .env.example
├── .gitignore
├── alembic.ini
└── requirements.txt
```

Create modules when implementing them; the structure is a guide and does
not require every file to exist on day one.

## 4. Responsibilities by layer

### `main.py`

-   Creates the FastAPI application.
-   Configures CORS for the frontend origin.
-   Includes API routers under `/api/v1`.
-   Exposes a simple health endpoint if useful.

### `database.py`

-   Reads the database URL from configuration.
-   Creates the SQLAlchemy engine and session factory.
-   Provides a database session dependency.
-   Ensures sessions are closed after requests.

### `dependencies.py`

-   Provides shared dependencies such as `get_db`.
-   Provides `get_current_user`, which validates the bearer JWT and
    loads the authenticated user.
-   Routers use these dependencies to protect endpoints.

### `models/`

Defines SQLAlchemy database tables and relationships. Models describe
how information is stored; they should not contain HTTP request
handling.

### `schemas/`

Defines Pydantic request and response schemas. Schemas validate incoming
data and control which fields are returned. Never return password
hashes.

### `routers/`

Defines HTTP endpoints, receives requests, applies dependencies, calls
service functions, and returns response schemas. Keep complex business
logic out of routers.

### `services/`

Contains application rules: - Registration and login logic. - Group and
membership rules. - Expense creation and split calculations. - Balance
calculations. - Settlement suggestion generation and repayment
recording.

### `core/`

Contains application configuration and security helpers such as password
hashing and JWT creation/verification.

### `alembic/`

Stores database migrations. Use migrations to create and evolve database
tables rather than relying on ad-hoc production schema changes.

## 5. Database design

Use six core tables.

### 5.1 `users`

Stores registered accounts.

  Column          Type       Notes
  --------------- ---------- ------------------------------------------
  id              Integer    Primary key
  name            String     Required
  email           String     Required, unique, indexed
  password_hash   String     Required; never store plaintext password
  created_at      DateTime   Creation timestamp

### 5.2 `groups`

Stores expense groups.

  Column        Type               Notes
  ------------- ------------------ -------------------------
  id            Integer            Primary key
  name          String             Required
  description   String, nullable   Optional
  created_by    Integer            Foreign key to users.id
  created_at    DateTime           Creation timestamp

The creator should also be a member of the group. Enforce this when
creating a group.

### 5.3 `group_members`

Many-to-many association between users and groups.

  Column      Type       Notes
  ----------- ---------- --------------------------
  id          Integer    Primary key
  group_id    Integer    Foreign key to groups.id
  user_id     Integer    Foreign key to users.id
  joined_at   DateTime   Join timestamp

Add a unique constraint on `(group_id, user_id)` so the same user cannot
be added to a group twice.

For the first version, add existing registered users by email. Do not
build email invitations unless time permits.

### 5.4 `expenses`

Stores the overall expense.

  Column         Type               Notes
  -------------- ------------------ -----------------------------------
  id             Integer            Primary key
  group_id       Integer            Foreign key to groups.id
  paid_by        Integer            Foreign key to users.id
  description    String             Required
  amount         Numeric(12,2)      Must be greater than zero
  category       String, nullable   Optional
  split_type     String             `equal`, `exact`, or `percentage`
  expense_date   Date               Expense date
  created_at     DateTime           Creation timestamp

The payer must be a member of the group.

### 5.5 `expense_splits`

Stores each participant's share of one expense.

  Column        Type            Notes
  ------------- --------------- ----------------------------
  id            Integer         Primary key
  expense_id    Integer         Foreign key to expenses.id
  user_id       Integer         Foreign key to users.id
  owed_amount   Numeric(12,2)   That member's share

Add a unique constraint on `(expense_id, user_id)` so a member has one
split row per expense.

Every split participant must be a member of the expense's group. The sum
of all `owed_amount` values must equal the expense amount exactly to two
decimal places.

The payer should normally be included as a participant if the payer
shares the expense. The request must explicitly define the participants;
do not automatically assume every group member participates.

### 5.6 `settlements`

Stores repayments that have actually been recorded.

  Column         Type            Notes
  -------------- --------------- ---------------------------------
  id             Integer         Primary key
  group_id       Integer         Foreign key to groups.id
  paid_by        Integer         User who sent the repayment
  paid_to        Integer         User who received the repayment
  amount         Numeric(12,2)   Must be greater than zero
  payment_date   Date            Date of repayment
  created_at     DateTime        Record creation timestamp

Both users must be members of the group, and `paid_by` must differ from
`paid_to`.

A settlement suggestion is not itself a payment. Only a row in
`settlements` represents a repayment recorded by the application.

## 6. Database relationships

-   One user can create many groups.
-   Users and groups have a many-to-many relationship through
    `group_members`.
-   One group has many expenses.
-   One user can pay many expenses.
-   One expense has many expense split rows.
-   One user can have many expense split rows.
-   One group has many settlements.
-   Each settlement has a payer and a recipient, both users.

Suggested entity relationship diagram:

``` mermaid
erDiagram
    USERS ||--o{ GROUPS : creates
    USERS ||--o{ GROUP_MEMBERS : joins
    GROUPS ||--o{ GROUP_MEMBERS : contains
    GROUPS ||--o{ EXPENSES : has
    USERS ||--o{ EXPENSES : pays
    EXPENSES ||--|{ EXPENSE_SPLITS : contains
    USERS ||--o{ EXPENSE_SPLITS : owes
    GROUPS ||--o{ SETTLEMENTS : records
    USERS ||--o{ SETTLEMENTS : sends
    USERS ||--o{ SETTLEMENTS : receives
```

## 7. Expense split rules

All monetary calculations must use decimal arithmetic, not binary
floating-point arithmetic. Store money using PostgreSQL `NUMERIC(12,2)`
and Python `Decimal`.

### 7.1 Equal split

Input: - Expense amount: 100.00 - Participants: four users

Each share is 25.00.

If an amount cannot be divided evenly to two decimal places, distribute
the remaining cents deterministically. For example, \$10.00 split three
ways can be stored as \$3.34, \$3.33, and \$3.33. The total must always
equal \$10.00.

### 7.2 Exact split

Input example:

``` json
{
  "amount": "100.00",
  "split_type": "exact",
  "splits": [
    {"user_id": 1, "amount": "40.00"},
    {"user_id": 2, "amount": "30.00"},
    {"user_id": 3, "amount": "20.00"},
    {"user_id": 4, "amount": "10.00"}
  ]
}
```

Validation: - Every amount must be non-negative; use positive amounts
for participants unless zero shares are intentionally supported. - No
duplicate user IDs. - Every participant must belong to the group. - The
sum of shares must equal the expense amount exactly.

### 7.3 Percentage split

Input example:

``` json
{
  "amount": "100.00",
  "split_type": "percentage",
  "splits": [
    {"user_id": 1, "percentage": "40"},
    {"user_id": 2, "percentage": "30"},
    {"user_id": 3, "percentage": "20"},
    {"user_id": 4, "percentage": "10"}
  ]
}
```

Validation: - Percentages must be non-negative. - No duplicate user
IDs. - Every participant must belong to the group. - Percentages must
total exactly 100. - Convert percentages to monetary shares using
`Decimal`, then distribute any rounding remainder deterministically so
stored shares add up exactly to the expense amount.

## 8. Balance calculation

For each user in a group, calculate:

``` text
net_balance = total_paid - total_owed + total_sent - total_received
```

Definitions: - `total_paid`: sum of expenses paid by the user in the
group. - `total_owed`: sum of the user's shares in `expense_splits` for
the group. - `total_sent`: sum of recorded settlements where the user is
`paid_by`. - `total_received`: sum of recorded settlements where the
user is `paid_to`.

Interpretation: - Positive net balance: other members collectively owe
this user money. - Negative net balance: this user owes other members
money. - Zero: the user is settled.

The sum of all members' net balances in a group should equal zero,
subject to exact decimal accounting. Use database queries or carefully
aggregated service logic. Avoid double-counting expenses or settlements.

Overall dashboard balances can be calculated by summing the user's net
balances across groups, while respecting the membership and visibility
rules.

## 9. Settlement suggestion algorithm

Settlement suggestions simplify the list of outstanding debts. They do
not create repayment records and do not move money.

Algorithm: 1. Fetch each group member's net balance. 2. Put positive
balances in a `creditors` list (members who should receive money). 3.
Put negative balances in a `debtors` list (members who need to pay). 4.
While both lists contain non-zero balances: - Select one debtor and one
creditor. - The suggested payment is the smaller of the debtor's amount
owed and the creditor's amount to receive. - Create a suggestion from
debtor to creditor for that amount. - Reduce both outstanding amounts by
the suggested payment. - Move to the next debtor or creditor when its
remaining amount reaches zero. 5. Return the suggestions.

Example:

  User      Net balance
  ------- -------------
  Yonas          +60.00
  Abel           -30.00
  Dawit          -20.00
  Sami           -10.00

Suggestions: - Abel pays Yonas 30.00. - Dawit pays Yonas 20.00. - Sami
pays Yonas 10.00.

The suggestions should sum to the total amount owed and total amount
receivable.

## 10. Authentication and authorization

### Registration

-   Accept name, email, and password.
-   Normalize email consistently.
-   Reject duplicate email addresses.
-   Hash the password with a modern password-hashing algorithm.
-   Save the user and return a safe user response without the password
    hash.

### Login

-   Verify the email and password.
-   Return a signed JWT access token.
-   Include the user's identifier in the token subject (`sub`).
-   Configure a reasonable token expiration.
-   Never return the stored password hash.

### Protected endpoints

-   Read the bearer token from the `Authorization` header.
-   Verify the JWT signature and expiration.
-   Load the current user from the database.
-   Return `401 Unauthorized` for missing or invalid authentication.

### Authorization checks

Authentication answers: "Who is making this request?" Authorization
answers: "Is this user allowed to perform this action?"

For every group, expense, balance, and settlement operation: - Verify
the current user belongs to the relevant group. - Verify referenced
users are members of that group. - Do not allow a user to access another
group's records by changing an ID in the URL. - Restrict group/member
management and expense editing/deletion according to clear rules. - Do
not trust a `user_id` supplied by the client as the identity of the
logged-in user. Use the authenticated user dependency.

## 11. API design

Use a consistent prefix:

``` text
/api/v1
```

### Authentication

  Method   Endpoint           Purpose
  -------- ------------------ --------------------------------
  POST     `/auth/register`   Register
  POST     `/auth/login`      Login and receive access token

### Users

  Method   Endpoint      Purpose
  -------- ------------- ----------------------------------
  GET      `/users/me`   Get authenticated user's profile

### Groups

  ----------------------------------------------------------------------------------------
  Method                  Endpoint                                 Purpose
  ----------------------- ---------------------------------------- -----------------------
  POST                    `/groups/`                               Create group

  GET                     `/groups/`                               List groups for current
                                                                   user

  GET                     `/groups/{group_id}`                     Get group details

  POST                    `/groups/{group_id}/members`             Add an existing
                                                                   registered user

  DELETE                  `/groups/{group_id}/members/{user_id}`   Remove a member, if
                                                                   permitted
  ----------------------------------------------------------------------------------------

### Expenses

  Method   Endpoint                   Purpose
  -------- -------------------------- ---------------------------------------
  POST     `/expenses/`               Create expense
  GET      `/expenses/`               List expenses visible to current user
  GET      `/expenses/{expense_id}`   Get expense details
  PUT      `/expenses/{expense_id}`   Update expense, if permitted
  DELETE   `/expenses/{expense_id}`   Delete expense, if permitted

Expense list filters may include: - `group_id` - `category` -
`payer_id` - `search` (description) - `start_date` - `end_date`

Example:

``` text
GET /api/v1/expenses/?group_id=1&category=food&search=groceries
```

### Balances

  -------------------------------------------------------------------------------
  Method                  Endpoint                        Purpose
  ----------------------- ------------------------------- -----------------------
  GET                     `/groups/{group_id}/balances`   Get member balances for
                                                          a group

  GET                     `/balances/summary`             Get current user's
                                                          overall balance summary
  -------------------------------------------------------------------------------

### Settlements

  ----------------------------------------------------------------------------------------------
  Method                  Endpoint                                       Purpose
  ----------------------- ---------------------------------------------- -----------------------
  GET                     `/groups/{group_id}/settlements/suggestions`   Generate settlement
                                                                         suggestions

  POST                    `/settlements/`                                Record a repayment

  GET                     `/settlements/`                                List repayments visible
                                                                         to current user
  ----------------------------------------------------------------------------------------------

A settlement request should identify the group, recipient, amount, and
payment date. The authenticated user is the payer; do not accept the
payer identity as trusted client input.

## 12. Suggested request and response shapes

These are design examples. Keep the final Pydantic schemas and frontend
TypeScript types synchronized.

### Create group request

``` json
{
  "name": "Campus Project",
  "description": "Shared project costs"
}
```

### Add member request

``` json
{
  "email": "abel@example.com"
}
```

### Create equal expense request

``` json
{
  "group_id": 1,
  "description": "Lunch",
  "amount": "100.00",
  "category": "Food",
  "paid_by": 1,
  "expense_date": "2026-11-21",
  "split_type": "equal",
  "participant_ids": [1, 2, 3, 4]
}
```

### Record repayment request

``` json
{
  "group_id": 1,
  "paid_to": 1,
  "amount": "25.00",
  "payment_date": "2026-11-21"
}
```

The authenticated user is the payer (`paid_by`). The backend validates
that both users belong to the group.

## 13. Request processing flow

Example: create an expense.

1.  React sends `POST /api/v1/expenses/` with a bearer token and JSON
    body.
2.  The expense router receives the request.
3.  Authentication dependency verifies the token and loads the current
    user.
4.  Pydantic validates the request shape and basic field types.
5.  The expense service verifies group membership, payer, and
    participants.
6.  The service calculates equal, exact, or percentage shares using
    `Decimal`.
7.  The service verifies that split rows total the expense amount.
8.  The service creates the expense and split rows in one database
    transaction.
9.  The backend commits the transaction and returns the expense
    response.
10. React refreshes the expense list and balances.

Use a transaction so an expense cannot be saved without its
corresponding split rows.

## 14. Error handling

Use appropriate HTTP status codes:

-   `400 Bad Request`: business rule violation, such as split totals not
    matching.
-   `401 Unauthorized`: missing or invalid token.
-   `403 Forbidden`: authenticated user is not allowed to perform an
    action.
-   `404 Not Found`: requested resource does not exist or should not be
    exposed.
-   `409 Conflict`: duplicate email or duplicate group membership.
-   `422 Unprocessable Entity`: request schema validation error.
-   `500 Internal Server Error`: unexpected server error.

Return clear, consistent error messages. Do not expose stack traces,
database credentials, password hashes, or secrets to clients.

## 15. Configuration and environment variables

Keep secrets out of source control.

Example `.env.example`:

``` env
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/smart_expense_db
SECRET_KEY=replace_with_a_long_random_secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
FRONTEND_ORIGIN=http://localhost:5173
```

Use a settings class in `core/config.py` to read and validate
environment variables. Commit `.env.example`, but do not commit `.env`.

## 16. Database integrity and implementation notes

-   Use foreign keys for relationships.
-   Use unique constraints for user email and group membership.
-   Use `NUMERIC(12,2)` for money.
-   Use `Decimal` in Python.
-   Use database transactions for expense plus split creation and
    updates.
-   When editing an expense, update the expense and its split rows
    atomically.
-   When deleting an expense, ensure its split rows are deleted through
    a controlled cascade or explicit transaction.
-   Use Alembic migrations.
-   Ensure the group creator is a member.
-   Ensure the payer and all split participants belong to the expense's
    group.
-   Ensure settlements are between two distinct members of the same
    group.
-   A recorded repayment must affect balances exactly once.

## 17. Backend implementation order

Recommended implementation order:

1.  Create virtual environment and install dependencies.
2.  Configure FastAPI, PostgreSQL, SQLAlchemy, and database session
    dependency.
3.  Create models and Alembic migration.
4.  Implement registration and login with password hashing and JWT.
5.  Implement current-user dependency and protected user profile
    endpoint.
6.  Implement group creation and listing.
7.  Implement adding/listing/removing group members with authorization
    checks.
8.  Implement expense creation with equal split.
9.  Add exact and percentage split validation and calculation.
10. Implement expense listing, filtering, update, and deletion as time
    permits.
11. Implement group and overall balance calculations.
12. Implement settlement suggestions.
13. Implement repayment recording and settlement history.
14. Test endpoints in FastAPI Swagger UI (`/docs`) and connect the
    frontend.

## 18. Testing checklist

### Authentication

-   Register a new user.
-   Reject duplicate email.
-   Reject incorrect login credentials.
-   Reject protected requests without a token.
-   Reject expired or invalid tokens.

### Groups

-   Create a group.
-   Confirm creator is a member.
-   List only groups the current user belongs to.
-   Add an existing user.
-   Reject duplicate membership.
-   Reject access by a non-member.

### Expenses

-   Create an equal split.
-   Create an exact split whose shares match the total.
-   Reject an exact split whose shares do not match.
-   Create a percentage split totaling 100%.
-   Reject a percentage split not totaling 100%.
-   Reject a payer or participant who is not a group member.
-   Confirm saved split rows total the expense amount.

### Balances and settlements

-   Verify positive, negative, and zero balances.
-   Verify group balances sum to zero.
-   Verify settlement suggestions clear all outstanding balances when
    applied.
-   Record a repayment and verify both users' balances change correctly.
-   Confirm suggestions are not automatically recorded repayments.

## 19. Definition of done

The backend is ready for the first project submission when:

-   Registration and login work.
-   JWT-protected endpoints work.
-   Users can create and list groups.
-   Group members can be added.
-   Users can create expenses using equal, exact, and percentage splits.
-   Split totals are validated on the backend.
-   Group balances are calculated correctly.
-   Settlement suggestions are generated correctly.
-   Repayments can be recorded and affect balances.
-   Expense listing and basic filters work if time permits.
-   Database migrations and environment configuration are documented.
-   The frontend can communicate with the backend.
-   API behavior has been tested using Swagger UI or another API client.

## 20. Scope control for the submission

Prioritize a working end-to-end core workflow over optional complexity.

Must-have: - Authentication - Groups and members - Expense creation and
all three split modes - Backend validation - Balance calculation -
Settlement suggestions - Repayment recording

If time is short, simplify: - Profile editing - Advanced activity feed -
Complex permissions and roles - Email invitations and notifications -
Real payment integration - Advanced analytics

Do not remove authorization checks or financial validation to save time.
