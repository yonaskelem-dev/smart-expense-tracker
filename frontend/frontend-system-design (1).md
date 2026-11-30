# Frontend System Design

## Smart Expense & Bill-Splitting Tracker

> This document describes the frontend architecture, folder structure,
> screens, data flow, API integration, and implementation rules for the
> Smart Expense & Bill-Splitting Tracker. It is intended to be a project
> handoff document and can be shared with another AI assistant or
> developer.

## 1. Project overview

The Smart Expense & Bill-Splitting Tracker is a web application that
helps people record expenses shared with other people, calculate each
member's share, see who owes whom, and record repayments.

Example: - Yonas creates a group called `Campus Project`. - He adds
Abel, Dawit, and Sami. - Yonas records a \$100 expense and selects all
four members for an equal split. - Each member's share is \$25. -
Because Yonas paid the full \$100, Abel, Dawit, and Sami each owe Yonas
\$25.

The application tracks debts and repayments. It does not transfer real
money.

## 2. Technology stack

-   React
-   TypeScript
-   Vite
-   Tailwind CSS
-   React Router
-   Axios
-   React Context for authentication state
-   PostgreSQL-backed FastAPI backend

Keep the frontend simple. Do not add Redux, React Query, or other
state-management libraries unless there is a clear need.

## 3. Frontend folder structure

``` text
frontend/
├── public/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── assets/
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── Sidebar.tsx
│   │   ├── Loading.tsx
│   │   ├── ErrorMessage.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── dashboard/
│   │   │   ├── BalanceSummary.tsx
│   │   │   ├── GroupCard.tsx
│   │   │   └── RecentActivity.tsx
│   │   ├── groups/
│   │   │   ├── GroupForm.tsx
│   │   │   └── MemberList.tsx
│   │   └── expenses/
│   │       ├── ExpenseForm.tsx
│   │       ├── ExpenseList.tsx
│   │       └── SplitForm.tsx
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Groups.tsx
│   │   ├── GroupDetails.tsx
│   │   ├── Expenses.tsx
│   │   ├── Balances.tsx
│   │   └── Profile.tsx
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── services/
│   │   ├── api.ts
│   │   ├── authService.ts
│   │   ├── groupService.ts
│   │   ├── expenseService.ts
│   │   ├── balanceService.ts
│   │   └── settlementService.ts
│   ├── types/
│   │   ├── user.ts
│   │   ├── group.ts
│   │   ├── expense.ts
│   │   └── balance.ts
│   └── utils/
│       ├── formatCurrency.ts
│       └── formatDate.ts
├── .env
├── .gitignore
├── package.json
└── tsconfig.json
```

Create files only when the related feature is being implemented. Avoid
creating many empty files in advance.

## 4. Main screens and responsibilities

### 4.1 Register and Login

-   Register a user with name, email, and password.
-   Log in with email and password.
-   Show validation and API errors clearly.
-   On successful login, retain the access token and load the
    authenticated user.
-   Provide a logout action.

### 4.2 Dashboard

The dashboard should provide a quick summary:

-   **You are owed:** the total amount other members owe the current
    user.
-   **You owe:** the total amount the current user owes other members.
-   **Your groups:** groups the current user belongs to, with their
    individual balances.
-   **Recent activity:** recent expenses and recorded repayments.

Do not confuse the two balance directions: - Positive net balance: the
user should receive money. - Negative net balance: the user needs to pay
money.

The dashboard totals should be calculated from backend responses, not
independently guessed by the frontend.

### 4.3 Groups

-   List groups the current user belongs to.
-   Create a group with a name and optional description.
-   Open a group details page.
-   Display group members and group expenses.
-   Add an existing registered user by email, if supported by the
    backend.
-   Allow member removal only when permitted by backend rules.

### 4.4 Expenses

-   List expenses, preferably scoped to a selected group when viewing
    group details.
-   Create an expense with description, amount, category, date, payer,
    split type, and participants.
-   Support equal, exact-amount, and percentage splits.
-   Edit or delete an expense only when authorized by backend rules.
-   Search by description and filter by category, payer, and date range.

### 4.5 Balances and settlements

-   Display each member's net balance in a group.
-   Display settlement suggestions such as `Abel pays Yonas $25.00`.
-   Allow a user to record a repayment when it actually occurs.
-   Clearly distinguish a suggested settlement from a repayment that has
    been recorded.

### 4.6 Profile

-   Display the authenticated user's name and email.
-   Profile editing is optional for the first submission.

## 5. Routing design

Suggested routes:

``` text
/register
/login
/                       Dashboard (protected)
/groups                 Groups list (protected)
/groups/:groupId        Group details (protected)
/expenses               Expenses (protected)
/balances               Overall balances (protected)
/profile                Profile (protected)
```

`ProtectedRoute` checks whether an authenticated session exists. If not,
redirect to `/login`.

Frontend route protection is only a user-experience feature. The backend
must independently authenticate and authorize every protected API
request.

## 6. Frontend data flow

Example: creating an expense.

1.  The user opens a group and selects `Add Expense`.
2.  `ExpenseForm.tsx` collects the description, amount, payer, date,
    participants, and split information.
3.  The form performs basic user-friendly checks.
4.  It calls a function in `expenseService.ts`.
5.  `expenseService.ts` uses the shared Axios instance in `api.ts`.
6.  Axios sends the request to the FastAPI backend with the JWT access
    token.
7.  The backend validates permissions, split totals, and business rules,
    then saves the expense and its split rows.
8.  The backend returns the created expense.
9.  The frontend refreshes the expense list and relevant balances, then
    displays a success message.

The backend is the source of truth for financial calculations. Frontend
calculations may be used for previews only.

## 7. API integration conventions

Use one shared Axios instance in `services/api.ts`.

Suggested environment variable:

``` env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

The Axios instance should: - Set `baseURL` from `VITE_API_BASE_URL`. -
Set `Content-Type: application/json` for JSON requests. - Attach the
access token as `Authorization: Bearer <token>` when available. - Handle
`401 Unauthorized` consistently, such as clearing the invalid session
and redirecting to login.

Suggested service responsibilities:

  Service                  Responsibility
  ------------------------ -----------------------------------------------
  `authService.ts`         Register, login, current user
  `groupService.ts`        List, create, retrieve groups, manage members
  `expenseService.ts`      List, create, update, delete expenses
  `balanceService.ts`      Fetch overall and group balances
  `settlementService.ts`   Fetch suggestions and record repayments

All endpoint paths must match the backend API. Do not invent endpoints
on the frontend.

## 8. TypeScript data types

Keep frontend types aligned with the backend Pydantic response schemas.

Example types (adjust field names to match the implemented API):

``` ts
export type SplitType = "equal" | "exact" | "percentage";

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Group {
  id: number;
  name: string;
  description: string | null;
  created_by: number;
  member_count?: number;
}

export interface ExpenseSplit {
  user_id: number;
  owed_amount: string;
}

export interface Expense {
  id: number;
  group_id: number;
  paid_by: number;
  description: string;
  amount: string;
  category: string | null;
  split_type: SplitType;
  expense_date: string;
  splits: ExpenseSplit[];
}

export interface MemberBalance {
  user_id: number;
  name: string;
  net_balance: string;
}

export interface SettlementSuggestion {
  from_user_id: number;
  from_user_name: string;
  to_user_id: number;
  to_user_name: string;
  amount: string;
}
```

Money values should be treated as decimal strings when returned by the
backend, unless the API deliberately defines another safe
representation. Avoid relying on JavaScript floating-point arithmetic
for authoritative financial calculations.

## 9. UI design direction

Use a clean, modern, responsive interface.

Recommended visual direction: - Blue as the primary color. - White cards
and content surfaces. - Subtle gray page background and borders. - Clear
typography and readable spacing. - Green for money owed to the user /
positive balances. - Red for money the user owes / negative balances. -
Responsive layout for desktop, tablet, and mobile.

Dashboard layout: 1. Balance summary. 2. Groups list. 3. Recent
activity.

Keep forms straightforward. The expense form should reveal exact-amount
or percentage inputs only when the corresponding split type is selected.

## 10. Validation and error handling

Frontend validation improves usability, but backend validation is
authoritative.

Validate before sending: - Required fields are not empty. - Amount is
greater than zero. - At least one participant is selected. - Exact split
amounts add up to the expense total. - Percentage shares add up to
100%. - Date and selected payer are valid.

Show: - Loading indicators while requests are running. - Clear error
messages when requests fail. - Empty states when there are no groups or
expenses. - Success feedback after creating or recording something. -
Confirmation before destructive actions such as deleting an expense or
removing a member.

Do not silently swallow API errors.

## 11. Authentication handling

For a time-limited student project, a simple JWT access-token flow may
be used. Store the token consistently and attach it to protected
requests.

For a production application, prefer secure HttpOnly cookies or another
carefully designed token strategy. Browser local storage is simpler for
a demo but is more exposed if the application has an XSS vulnerability.

Never store a user's plaintext password in frontend state beyond the
time needed to submit the form. Never commit secrets or real
credentials.

## 12. Frontend implementation order

Build in this order to reduce integration risk:

1.  Create the Vite React TypeScript project and configure Tailwind.
2.  Create the shared Axios instance and environment variable.
3.  Implement registration and login.
4.  Implement authentication context and protected routes.
5.  Implement groups list, create group, and group details.
6.  Implement member management.
7.  Implement expense creation with equal split.
8.  Add exact and percentage split modes.
9.  Implement expense list, edit/delete, search, and filters as time
    permits.
10. Implement balances and settlement suggestions.
11. Implement repayment recording.
12. Build/polish the dashboard and test responsive layouts.

## 13. Important implementation rules

-   Keep API calls in `services/`, not directly scattered across page
    components.
-   Keep reusable UI in `components/`.
-   Keep page-level composition in `pages/`.
-   Keep shared authentication state in `AuthContext`.
-   Keep TypeScript types in `types/`.
-   Do not duplicate financial calculation logic in multiple components.
-   The backend is authoritative for balances and settlement
    suggestions.
-   Match request and response fields to the actual backend schemas.
-   Do not claim that a suggested payment has happened until a repayment
    is recorded.
-   Do not build real payment processing; this project tracks expenses
    and repayments only.

## 14. Definition of done

The frontend is ready for submission when a user can:

-   Register and log in.
-   Access protected pages after login.
-   Create and view groups.
-   Add members to a group.
-   Create expenses with equal, exact, and percentage splits.
-   View expenses.
-   View group balances and settlement suggestions.
-   Record a repayment.
-   Search or filter expenses if time permits.
-   See useful loading, empty, success, and error states.

The interface should work at common desktop and mobile widths, and all
API integrations should use the actual backend endpoints.


## 21. Exact dashboard layout reference

The user-provided dashboard screenshot is the primary visual reference for the application. Recreate its overall arrangement and visual hierarchy rather than designing a different dashboard layout.

### Desktop layout

Use a two-column top section:
- **Left column: Your Balances** — a compact card showing the current user's balances with other members.
- **Right column: Your Groups** — a wider card showing the user's groups and a `Create Group` action.

Place **Recent Activity** in a full-width card below both columns.

```text
Dashboard
┌──────────────────────┬────────────────────────────────────────┐
│ Your Balances        │ Your Groups                  + Create   │
│                      │                                        │
│ You are owed         │ Weekend Trip                           │
│  • John Doe          │  4 members        12 expenses           │
│  • Sarah Wilson      │  Group balance                         │
│                      │                                        │
│ You owe              │ House Expenses                         │
│  • Mike Johnson      │  3 members        25 expenses           │
│                      │  Group balance                         │
└──────────────────────┴────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│ Recent Activity                                      View All  │
│                                                               │
│ Recent expense, repayment, and group-creation events           │
└───────────────────────────────────────────────────────────────┘
```

### Your Balances card

Follow the screenshot's compact left-side card:
- Card heading: `Your Balances`.
- Show the current user's overall net balance near the heading.
- Divide the content into two labeled sections:
  - `You are owed`: people who need to pay the current user.
  - `You owe`: people the current user needs to pay.
- Each person row should show an avatar/initial, person's name, and amount.
- Use green text for money owed to the current user and red text for money the current user owes.
- A `Remind` action may be shown beside an amount as a UI placeholder if reminders are not implemented.
- A `Settle Up` action should lead to the repayment-recording flow; it must not imply that a payment was made merely because the button was clicked.

### Your Groups card

Follow the screenshot's wider top-right card:
- Card heading: `Your Groups`.
- Put a `Create Group` button in the heading row.
- Display each group as a separate horizontal row/card.
- Show the group initial or a simple icon, group name, member count, expense count, and the current user's balance in that group.
- Use green for a positive balance (the user is owed money) and red for a negative balance (the user owes money).
- A group row should open the corresponding group details page.
- A row menu may contain actions such as viewing group details or managing the group, subject to permissions.

### Recent Activity card

Follow the screenshot's full-width lower card:
- Card heading: `Recent Activity`.
- Include a `View All` link/action.
- Show a chronological list of recent events, such as:
  - A member added an expense.
  - The current user recorded a repayment.
  - The current user created a group.
- Each row should have a small event icon, a concise description, and a relative or formatted timestamp.
- The activity feed must be based on real backend data. If a dedicated activity API is not implemented in the first version, show recent expenses and settlements from existing endpoints and omit unsupported event types rather than inventing activity.

### Visual styling

Match the screenshot's restrained, minimal style:
- White card surfaces on a very light neutral page background.
- Thin, subtle card borders and soft shadows.
- Rounded card corners.
- Compact spacing and simple typography.
- Minimal monochrome icons.
- Green for positive balances and red for negative balances.
- Avoid large decorative graphics, gradients, or unnecessary charts.
- Keep the dashboard visually balanced, with the balance card narrower than the groups card.
- On smaller screens, stack the cards vertically in this order: Your Balances, Your Groups, Recent Activity.

### Dashboard data rules

- `You are owed` is the sum of positive outstanding balances owed to the current user.
- `You owe` is the absolute sum of negative outstanding balances the current user owes to other members.
- A group's displayed balance is the current user's net balance in that group.
- Do not add a group's balance to the overall balance a second time; the overall figure is an aggregate across groups.
- Use backend balance responses as the source of truth.
- Do not display sample names, amounts, or activity as real user data. Use empty states when the account has no records.

This section overrides any earlier ambiguity about dashboard arrangement: the provided screenshot is the required dashboard layout reference.
