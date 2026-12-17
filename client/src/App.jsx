
import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import "./App.css";

const API = "http://localhost:5000/api";

// Generate local dates
function getDate(offset = 0) {
    const date = new Date();
    date.setDate(date.getDate() + offset);

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

// Communicate with Express.js
async function request(endpoint, options) {
    const response = await fetch(`${API}${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function App() {

    // Application data
    const [cars, setCars] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [locations, setLocations] = useState([]);

    // Vehicle filters
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [sort, setSort] = useState("default");

    // Dark mode
    const [darkMode, setDarkMode] = useState(
        () => localStorage.getItem("drivenow-theme") === "dark"
    );

    // Favourite vehicles
    const [favourites, setFavourites] = useState(() => {
        try {
            const saved = JSON.parse(
                localStorage.getItem("drivenow-favourites") || "[]"
            );

            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    });

    const [showFavourites, setShowFavourites] = useState(false);

    // Booking filters
    const [bookingFilter, setBookingFilter] = useState("All");

    // Reservation form
    const [selectedCar, setSelectedCar] = useState(null);
    const [customerName, setCustomerName] = useState("");
    const [email, setEmail] = useState("");
    const [location, setLocation] = useState("");
    const [startDate, setStartDate] = useState(getDate());
    const [endDate, setEndDate] = useState(getDate(1));

    // Application status
    const [confirmation, setConfirmation] = useState(null);
    const [error, setError] = useState("");
    const [pageError, setPageError] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Load vehicles, locations and reservations
    useEffect(() => {
        async function loadData() {
            try {
                const [carData, bookingData, locationData] =
                    await Promise.all([
                        request("/cars"),
                        request("/bookings"),
                        request("/locations")
                    ]);

                setCars(carData);
                setBookings(bookingData);
                setLocations(locationData);
                setLocation(locationData[0] || "");

            } catch (err) {
                setPageError(err.message);
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, []);

    // Save theme preference
    useEffect(() => {
        document.body.classList.toggle("dark-mode", darkMode);

        localStorage.setItem(
            "drivenow-theme",
            darkMode ? "dark" : "light"
        );
    }, [darkMode]);

    // Save favourite vehicles
    useEffect(() => {
        localStorage.setItem(
            "drivenow-favourites",
            JSON.stringify(favourites)
        );
    }, [favourites]);

    // Prevent background scrolling when modal is open
    useEffect(() => {
        if (!selectedCar) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [selectedCar]);

    // Add or remove favourite
    function toggleFavourite(id) {
        setFavourites(previous =>
            previous.includes(id)
                ? previous.filter(item => item !== id)
                : [...previous, id]
        );
    }

    // Search, filter and sort vehicles
    const filteredCars = cars
        .filter(car => {
            const matchesSearch =
                `${car.name} ${car.brand}`
                    .toLowerCase()
                    .includes(search.toLowerCase());

            const matchesCategory =
                category === "All" ||
                car.category === category;

            const matchesFavourite =
                !showFavourites ||
                favourites.includes(car.id);

            return (
                matchesSearch &&
                matchesCategory &&
                matchesFavourite
            );
        })
        .sort((a, b) => {
            if (sort === "low") {
                return a.price - b.price;
            }

            if (sort === "high") {
                return b.price - a.price;
            }

            return a.id - b.id;
        });

    const categories = [
        "All",
        ...new Set(cars.map(car => car.category))
    ];

    // Filter reservations
    const filteredBookings = bookings.filter(booking =>
        bookingFilter === "All" ||
        booking.status === bookingFilter
    );

    // Calculate rental duration and price
    const days = Math.max(
        0,
        Math.round(
            (new Date(endDate) - new Date(startDate)) /
            86400000
        ) || 0
    );

    const totalPrice = selectedCar
        ? selectedCar.price * days
        : 0;

    // Reset vehicle filters
    function resetFilters() {
        setSearch("");
        setCategory("All");
        setSort("default");
        setShowFavourites(false);
    }

    // Open reservation window
    function openBooking(car) {
        setSelectedCar(car);
        setCustomerName("");
        setEmail("");
        setStartDate(getDate());
        setEndDate(getDate(1));
        setLocation(locations[0] || "");
        setConfirmation(null);
        setError("");
    }

    // Close reservation window
    function closeBooking() {
        if (submitting) return;

        setSelectedCar(null);
        setConfirmation(null);
        setError("");
    }

    // Submit reservation
    async function confirmBooking(event) {
        event.preventDefault();

        if (submitting) return;

        setError("");

        if (days < 1 || days > 30) {
            setError(
                "Rental duration must be between 1 and 30 days."
            );
            return;
        }

        if (startDate < getDate()) {
            setError("Collection date cannot be in the past.");
            return;
        }

        if (!customerName.trim() || !email.trim() || !location) {
            setError("Please complete all required fields.");
            return;
        }

        setSubmitting(true);

        try {
            const data = await request("/bookings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    carId: selectedCar.id,
                    customerName: customerName.trim(),
                    email: email.trim(),
                    location,
                    startDate,
                    endDate
                })
            });

            setConfirmation(data.booking);

            setBookings(previous => [
                ...previous,
                data.booking
            ]);

            setBookingFilter("All");

        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    // Cancel reservation
    async function cancelBooking(id) {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) return;

        try {
            const data = await request(`/bookings/${id}`, {
                method: "DELETE"
            });

            setBookings(previous =>
                previous.map(booking =>
                    booking.id === id
                        ? data.booking
                        : booking
                )
            );

        } catch (err) {
            window.alert(err.message);
        }
    }

    return (
        <>
            <Navbar
                darkMode={darkMode}
                toggleTheme={() =>
                    setDarkMode(previous => !previous)
                }
            />

            {/* HERO SECTION */}

            <section className="hero" id="home">
                <div className="hero-content">
                    <div className="hero-label">
                        PREMIUM CAR RENTAL
                    </div>

                    <h1>
                        Your Journey.
                        <br />
                        <span>Your Choice.</span>
                    </h1>

                    <p>
                        Discover your perfect vehicle.
                        Affordable prices, premium cars
                        and flexible rental options.
                    </p>

                    <a href="#cars" className="primary-button">
                        Explore Our Cars
                    </a>
                </div>
            </section>

            {/* BENEFITS */}

            <section className="benefits">
                <div className="benefit">
                    <div className="benefit-icon">🚗</div>
                    <h3>Premium Vehicles</h3>
                    <p>Choose from our range of quality cars.</p>
                </div>

                <div className="benefit">
                    <div className="benefit-icon">💷</div>
                    <h3>Affordable Prices</h3>
                    <p>Transparent pricing with no hidden fees.</p>
                </div>

                <div className="benefit">
                    <div className="benefit-icon">📅</div>
                    <h3>Flexible Rentals</h3>
                    <p>Book your vehicle for up to 30 days.</p>
                </div>
            </section>

            {/* VEHICLE CATALOGUE */}

            <section className="catalogue" id="cars">
                <div className="section-heading">
                    <span>OUR VEHICLES</span>
                    <h2>Find Your Perfect Car</h2>
                    <p>
                        Browse our collection and choose
                        your next vehicle.
                    </p>
                </div>

                <div className="filters">

                    <div className="search-box">
                        <span>🔍</span>

                        <input
                            type="search"
                            aria-label="Search vehicles"
                            placeholder="Search vehicles..."
                            value={search}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>

                    <select
                        aria-label="Vehicle category"
                        value={category}
                        onChange={event =>
                            setCategory(event.target.value)
                        }
                    >
                        {categories.map(item => (
                            <option key={item} value={item}>
                                {item === "All"
                                    ? "All Categories"
                                    : item}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Sort vehicles"
                        value={sort}
                        onChange={event =>
                            setSort(event.target.value)
                        }
                    >
                        <option value="default">
                            Default Sorting
                        </option>

                        <option value="low">
                            Price: Low to High
                        </option>

                        <option value="high">
                            Price: High to Low
                        </option>
                    </select>

                    <button
                        className={`favourite-filter ${
                            showFavourites ? "active" : ""
                        }`}
                        onClick={() =>
                            setShowFavourites(previous => !previous)
                        }
                        aria-pressed={showFavourites}
                    >
                        ♥ Favourites ({favourites.length})
                    </button>

                    <button
                        className="reset-button"
                        onClick={resetFilters}
                    >
                        Reset
                    </button>
                </div>

                {loading && (
                    <p className="loading-message">
                        Loading vehicles...
                    </p>
                )}

                {pageError && (
                    <p className="booking-error" role="alert">
                        {pageError}. Check that Express.js
                        is running on port 5000.
                    </p>
                )}

                <p className="results">
                    {filteredCars.length} vehicles found
                </p>

                <div className="car-grid">
                    {filteredCars.map(car => (
                        <article className="car-card" key={car.id}>

                            <div className="car-image">

                                <span className="category-badge">
                                    {car.category}
                                </span>

                                <button
                                    className={`favourite-button ${
                                        favourites.includes(car.id)
                                            ? "is-favourite"
                                            : ""
                                    }`}
                                    onClick={() =>
                                        toggleFavourite(car.id)
                                    }
                                    aria-label={`Toggle favourite for ${car.name}`}
                                    aria-pressed={
                                        favourites.includes(car.id)
                                    }
                                >
                                    {favourites.includes(car.id)
                                        ? "♥"
                                        : "♡"}
                                </button>

                                <img
                                    src={car.image}
                                    alt={car.name}
                                />
                            </div>

                            <div className="car-content">

                                <h3>{car.name}</h3>

                                <p className="car-brand">
                                    {car.brand}
                                </p>

                                <div className="car-specs">
                                    <span>👥 {car.seats} Seats</span>
                                    <span>⚙ {car.transmission}</span>
                                    <span>⛽ {car.fuel}</span>
                                </div>

                                <div className="car-bottom">
                                    <div className="car-price">
                                        £{car.price}
                                        <small> / day</small>
                                    </div>

                                    <button
                                        className="rent-button"
                                        onClick={() =>
                                            openBooking(car)
                                        }
                                    >
                                        Rent Now
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>

                {!loading &&
                    !pageError &&
                    filteredCars.length === 0 && (
                        <div className="empty-bookings">
                            <h3>
                                {showFavourites
                                    ? "No matching favourite vehicles"
                                    : "No vehicles found"}
                            </h3>

                            <p>
                                Try changing your search or filters.
                            </p>

                            <button
                                className="primary-button"
                                onClick={resetFilters}
                            >
                                Reset Filters
                            </button>
                        </div>
                    )}
            </section>

            {/* MY BOOKINGS */}

            <section className="bookings-section" id="bookings">

                <div className="section-heading">
                    <span>YOUR RESERVATIONS</span>
                    <h2>My Bookings</h2>
                    <p>View and manage saved reservations.</p>
                </div>

                <div className="booking-filters">
                    {["All", "Confirmed", "Cancelled"].map(status => (
                        <button
                            key={status}
                            className={
                                bookingFilter === status
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                setBookingFilter(status)
                            }
                            aria-pressed={bookingFilter === status}
                        >
                            {status}
                        </button>
                    ))}
                </div>

                {filteredBookings.length === 0 ? (
                    <div className="empty-bookings">

                        <div className="empty-icon">📅</div>

                        <h3>
                            {bookingFilter === "All"
                                ? "No bookings yet"
                                : `No ${bookingFilter.toLowerCase()} bookings`}
                        </h3>

                        <p>
                            {bookingFilter === "All"
                                ? "Choose a vehicle to make your first reservation."
                                : "There are no reservations with this status."}
                        </p>

                        <a href="#cars" className="primary-button">
                            Browse Cars
                        </a>
                    </div>
                ) : (
                    <div className="bookings-grid">
                        {filteredBookings.map(booking => (
                            <article
                                className="saved-booking"
                                key={booking.id}
                            >
                                <img
                                    src={booking.image}
                                    alt={booking.carName}
                                />

                                <div className="saved-booking-content">

                                    <span className={
                                        `booking-status ${
                                            booking.status === "Confirmed"
                                                ? "confirmed"
                                                : "cancelled"
                                        }`
                                    }>
                                        {booking.status}
                                    </span>

                                    <h3>{booking.carName}</h3>

                                    <p>
                                        <strong>Reference:</strong>{" "}
                                        {booking.reference}
                                    </p>

                                    <p>
                                        <strong>Customer:</strong>{" "}
                                        {booking.customerName}
                                    </p>

                                    <p>
                                        <strong>Collection:</strong>{" "}
                                        {booking.location}
                                    </p>

                                    <p>
                                        <strong>From:</strong>{" "}
                                        {booking.startDate}
                                    </p>

                                    <p>
                                        <strong>To:</strong>{" "}
                                        {booking.endDate}
                                    </p>

                                    <p>
                                        <strong>Duration:</strong>{" "}
                                        {booking.days} days
                                    </p>

                                    <h3 className="booking-total">
                                        £{booking.totalPrice}
                                    </h3>

                                    {booking.status === "Confirmed" && (
                                        <button
                                            className="cancel-button"
                                            onClick={() =>
                                                cancelBooking(booking.id)
                                            }
                                        >
                                            Cancel Booking
                                        </button>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {/* ABOUT US */}

            <section className="about" id="about">

                <div className="section-heading">
                    <span>WHO WE ARE</span>
                    <h2>About DriveNow</h2>
                </div>

                <p>
                    DriveNow is a modern car rental application
                    designed to make vehicle reservations simple,
                    affordable and accessible.
                </p>

                <p>
                    Browse our collection of economy, luxury,
                    sports and SUV vehicles, compare rental prices
                    and manage your reservations from your desktop,
                    tablet or mobile device.
                </p>

                <a href="#cars" className="primary-button">
                    Find Your Next Car
                </a>
            </section>

            {/* FOOTER */}

            <footer>
                <div className="footer-content">
                    <div>
                        <h2>
                            Drive<span>Now</span>
                        </h2>

                        <p>Your Journey. Your Choice.</p>
                    </div>

                    <div className="footer-links">
                        <a href="#home">Home</a>
                        <a href="#cars">Browse Cars</a>
                        <a href="#bookings">My Bookings</a>
                        <a href="#about">About Us</a>
                    </div>
                </div>

                <div className="footer-bottom">
                    © 2026 DriveNow. University demonstration.
                </div>
            </footer>

            {/* RESERVATION MODAL */}

            {selectedCar && (
                <div
                    className="modal-overlay"
                    onClick={closeBooking}
                >
                    <div
                        className="booking-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Vehicle reservation"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            className="close-button"
                            aria-label="Close booking"
                            disabled={submitting}
                            onClick={closeBooking}
                        >
                            ✕
                        </button>

                        {confirmation ? (
                            <div className="booking-success">

                                <div className="success-icon">✓</div>

                                <h2>Booking Confirmed!</h2>

                                <p>
                                    Your vehicle has been reserved.
                                </p>

                                <div className="confirmation-details">

                                    <p>
                                        <strong>Reference:</strong>{" "}
                                        {confirmation.reference}
                                    </p>

                                    <p>
                                        <strong>Vehicle:</strong>{" "}
                                        {confirmation.carName}
                                    </p>

                                    <p>
                                        <strong>Collection:</strong>{" "}
                                        {confirmation.location}
                                    </p>

                                    <p>
                                        <strong>Duration:</strong>{" "}
                                        {confirmation.days} days
                                    </p>

                                    <h3>
                                        £{confirmation.totalPrice}
                                    </h3>
                                </div>

                                <a
                                    href="#bookings"
                                    className="primary-button"
                                    onClick={closeBooking}
                                >
                                    View My Bookings
                                </a>
                            </div>
                        ) : (
                            <>
                                <h2>Reserve Your Vehicle</h2>

                                <img
                                    src={selectedCar.image}
                                    alt={selectedCar.name}
                                />

                                <h2>{selectedCar.name}</h2>

                                <p className="modal-rate">
                                    £{selectedCar.price} per day
                                </p>

                                <form
                                    className="booking-form"
                                    onSubmit={confirmBooking}
                                >
                                    <div className="date-fields">

                                        <label>
                                            Collection Date

                                            <input
                                                type="date"
                                                required
                                                min={getDate()}
                                                value={startDate}
                                                onChange={event =>
                                                    setStartDate(
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Return Date

                                            <input
                                                type="date"
                                                required
                                                min={startDate}
                                                value={endDate}
                                                onChange={event =>
                                                    setEndDate(
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>
                                    </div>

                                    <label>
                                        Collection Location

                                        <select
                                            required
                                            value={location}
                                            onChange={event =>
                                                setLocation(
                                                    event.target.value
                                                )
                                            }
                                        >
                                            {locations.map(item => (
                                                <option
                                                    key={item}
                                                    value={item}
                                                >
                                                    {item}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label>
                                        Full Name

                                        <input
                                            type="text"
                                            required
                                            placeholder="Enter full name"
                                            value={customerName}
                                            onChange={event =>
                                                setCustomerName(
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>

                                    <label>
                                        Email Address

                                        <input
                                            type="email"
                                            required
                                            placeholder="customer@example.com"
                                            value={email}
                                            onChange={event =>
                                                setEmail(
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>

                                    <div className="price-summary">

                                        <div>
                                            <span>Daily Rate</span>
                                            <strong>
                                                £{selectedCar.price}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Rental Duration</span>
                                            <strong>{days} days</strong>
                                        </div>

                                        <div className="total-row">
                                            <span>Total Cost</span>
                                            <strong>£{totalPrice}</strong>
                                        </div>
                                    </div>

                                    {(days < 1 || days > 30) && (
                                        <p className="booking-error">
                                            Select a rental duration
                                            between 1 and 30 days.
                                        </p>
                                    )}

                                    {error && (
                                        <p
                                            className="booking-error"
                                            role="alert"
                                        >
                                            {error}
                                        </p>
                                    )}

                                    <button
                                        type="submit"
                                        className="primary-button"
                                        disabled={
                                            submitting ||
                                            days < 1 ||
                                            days > 30
                                        }
                                    >
                                        {submitting
                                            ? "Processing..."
                                            : "Confirm Booking"}
                                    </button>

                                    <small className="demo-notice">
                                        University demonstration only.
                                        Please use fictional details.
                                    </small>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

export default App;
