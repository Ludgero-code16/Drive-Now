
import { useState } from "react";

export default function Navbar({ darkMode, toggleTheme }) {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <nav className="navbar">
            <div className="nav-container">
                <a className="logo" href="#home">
                    🚘 Drive<strong>Now</strong>
                </a>

                <button
                    className="menu-button"
                    aria-label="Toggle navigation"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    {menuOpen ? "✕" : "☰"}
                </button>

                <div className={`nav-links ${menuOpen ? "active" : ""}`}>
                    <a href="#home" onClick={() => setMenuOpen(false)}>
                        Home
                    </a>

                    <a href="#cars" onClick={() => setMenuOpen(false)}>
                        Browse Cars
                    </a>

                    <a href="#bookings" onClick={() => setMenuOpen(false)}>
                        My Bookings
                    </a>

                    <a href="#about" onClick={() => setMenuOpen(false)}>
                        About Us
                    </a>
                </div>

                <div className="nav-actions">
                    <button
                        className="theme-button"
                        onClick={toggleTheme}
                        aria-label="Toggle dark mode"
                        aria-pressed={darkMode}
                    >
                        {darkMode ? "☀️" : "🌙"}
                    </button>

                    <a href="#cars" className="nav-button">
                        Rent a Car
                    </a>
                </div>
            </div>
        </nav>
    );
}
