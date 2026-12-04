
# Lab 5 · React

React + Vite + React Router v7

## Exercise 0.1 · Pure useReducer and Split Context

Open `/dashboard` to view **#JusticeForHimassTanVuu**. The dashboard starts in dark mode with Reels selected. Use the theme button to switch between dark and light, and use Evidence, Reels, or Chat to change the active section.

- `appReducer` returns new state for `TOGGLE_THEME` and `SET_ACTIVE_TAB` and returns the original state for unknown actions. `SET_ACTIVE_TAB` takes the section ID in `action.payload`.
- `AppProvider` uses `useReducer` and exposes state and dispatch through `AppStateContext` and `AppDispatchContext`. Consumers use `useAppState` and `useAppDispatch`.
- A theme-dependent effect sets `document.documentElement.dataset.theme`. `ThemeToggle` consumes only dispatch, and the CSS keyed to that attribute shows the appropriate button label.
- App state contains `theme` and `activeTab`. Pagination belongs in the component that owns the paginated content.

Run the reducer tests, lint, and production build with `npm test`, `npm run lint`, and `npm run build`.

## Lab 4 exercises

### Exercise 1.1 - Performance & Resiliency
- React.lazy()
- Suspense
- Skeleton Loading
- Route-level Code Splitting

[View Exercise 1.1](src/exercises/exercise-1.1/README.md)

### Exercise 1.2 - React Router v7
- Routes and Route
- Declarative Routing
- Element Prop Syntax

[View Exercise 1.2](src/exercises/exercise-1.2/README.md)

### Exercise 1.2.1 - Layout Architecture
- Nested Routes
- Outlet
- NavLink
- Active Link Styling

[View Exercise 1.2.1](src/exercises/exercise-1.2.1/README.md)

### Exercise 1.2.2 - Master-Detail View
- CSS Grid
- useParams()
- Dynamic Person Details
- 404 Handling

[View Exercise 1.2.2](src/exercises/exercise-1.2.2/README.md)

### Exercise 1.3 - Validation Anti-Patterns
- InputField
- SimpleForm
- Controlled Components
- Derived State Validation
- Avoiding useEffect Chains

[View Exercise 1.3](src/exercises/exercise-1.3/README.md)

## Project Structure

- src/components - Shared React components
- src/pages - Application pages
- src/data - Sample data
- src/exercises - Documentation for each exercise
- src/App.jsx - React Router configuration
- src/App.css - Application styling

## Installation

Install dependencies:

    npm install

Start the development server:

    npm run dev

Build for production:

    npm run build

## Demo Routes

| Exercise | Route |
|---|---|
| 0.1 | /dashboard |
| 1.1 | /people/1 |
| 1.2 | / |
| 1.2.1 | /people |
| 1.2.2 | /people/1 |
| 1.3 | /form |

## Technologies

- React
- Vite
- React Router v7
- JavaScript JSX
- CSS Grid
