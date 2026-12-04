
import { NavLink, Outlet } from "react-router";
import ThemeToggle from "./ThemeToggle";

export default function Layout() {
  return (
    <>
      <header>
        <div className="site-header">
          <h2>Lab 5 · React</h2>
          <ThemeToggle />
        </div>

        <nav aria-label="Main navigation">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "active" : ""
            }
          >
            Home
          </NavLink>

          <NavLink
            to="/people"
            className={({ isActive }) =>
              isActive ? "active" : ""
            }
          >
            Ex 1.2.2 - People
          </NavLink>

          <NavLink
            to="/form"
            className={({ isActive }) =>
              isActive ? "active" : ""
            }
          >
            Ex 1.3 - Form
          </NavLink>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>
    </>
  );
}
