
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// ========================================
// VEHICLE CATALOGUE
// ========================================

const cars = [
    {
        id: 1,
        name: "Mercedes C-Class",
        brand: "Mercedes",
        category: "Luxury",
        price: 65,
        seats: 5,
        transmission: "Automatic",
        fuel: "Diesel",
        image: "/images/mercedes.jpg"
    },
    {
        id: 2,
        name: "BMW 3 Series",
        brand: "BMW",
        category: "Luxury",
        price: 60,
        seats: 5,
        transmission: "Automatic",
        fuel: "Petrol",
        image: "/images/bmw.jpg"
    },
    {
        id: 3,
        name: "Audi Q8",
        brand: "Audi",
        category: "SUV",
        price: 110,
        seats: 5,
        transmission: "Automatic",
        fuel: "Diesel",
        image: "/images/audi.jpg"
    },
    {
        id: 4,
        name: "Range Rover Sport",
        brand: "Range Rover",
        category: "SUV",
        price: 130,
        seats: 5,
        transmission: "Automatic",
        fuel: "Diesel",
        image: "/images/rangerover.jpg"
    },
    {
        id: 5,
        name: "Volkswagen Golf",
        brand: "Volkswagen",
        category: "Economy",
        price: 35,
        seats: 5,
        transmission: "Manual",
        fuel: "Petrol",
        image: "/images/golf.jpg"
    },
    {
        id: 6,
        name: "Porsche 911",
        brand: "Porsche",
        category: "Sports",
        price: 180,
        seats: 4,
        transmission: "Automatic",
        fuel: "Petrol",
        image: "/images/porsche.jpg"
    },
    {
        id: 7,
        name: "Toyota Yaris",
        brand: "Toyota",
        category: "Economy",
        price: 25,
        seats: 5,
        transmission: "Automatic",
        fuel: "Hybrid",
        image: "/images/toyota.jpg"
    },
    {
        id: 8,
        name: "Tesla Model 3",
        brand: "Tesla",
        category: "Electric",
        price: 75,
        seats: 5,
        transmission: "Automatic",
        fuel: "Electric",
        image: "/images/tesla.jpg"
    },
    {
        id: 9,
        name: "Lamborghini Urus",
        brand: "Lamborghini",
        category: "Luxury",
        price: 350,
        seats: 5,
        transmission: "Automatic",
        fuel: "Petrol",
        image: "/images/lamborghini.jpg"
    }
];

// ========================================
// BOOKING STORAGE
// ========================================

const bookingsFile = path.join(
    __dirname,
    "bookings.json"
);

// Create storage file if it does not exist
if (!fs.existsSync(bookingsFile)) {
    fs.writeFileSync(bookingsFile, "[]");
}

// Initialise an empty storage file
if (!fs.readFileSync(bookingsFile, "utf8").trim()) {
    fs.writeFileSync(bookingsFile, "[]");
}

// Read saved bookings
function readBookings() {
    const data = fs.readFileSync(
        bookingsFile,
        "utf8"
    );

    return JSON.parse(data);
}

// Save bookings
function saveBookings(bookings) {
    fs.writeFileSync(
        bookingsFile,
        JSON.stringify(bookings, null, 4)
    );
}

// ========================================
// RENTAL DATE VALIDATION
// ========================================

function isValidDate(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(value);

    return (
        Number.isFinite(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function calculateDays(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    return Math.round(
        (end - start) / (1000 * 60 * 60 * 24)
    );
}

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(
        now.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        now.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

const locations = [
    "Manchester Airport",
    "Manchester City Centre",
    "Stockport",
    "Liverpool Airport",
    "London Heathrow"
];

// ========================================
// TEST API
// ========================================

app.get("/api", (req, res) => {
    res.json({
        message: "DriveNow API is running!"
    });
});

// ========================================
// VEHICLE API
// ========================================

// Get all vehicles
app.get("/api/cars", (req, res) => {
    res.json(cars);
});

// Get individual vehicle
app.get("/api/cars/:id", (req, res) => {
    const car = cars.find(
        car => car.id === Number(req.params.id)
    );

    if (!car) {
        return res.status(404).json({
            message: "Vehicle not found."
        });
    }

    res.json(car);
});

// Get collection locations
app.get("/api/locations", (req, res) => {
    res.json(locations);
});

// ========================================
// GET ALL BOOKINGS
// ========================================

app.get("/api/bookings", (req, res) => {
    res.json(readBookings());
});

// ========================================
// CREATE NEW BOOKING
// ========================================

app.post("/api/bookings", (req, res) => {

    const {
        carId,
        customerName,
        email,
        location,
        startDate,
        endDate
    } = req.body || {};

    // Validate customer details
    if (
        typeof customerName !== "string" ||
        !customerName.trim() ||
        typeof email !== "string" ||
        !email.trim() ||
        !location ||
        !startDate ||
        !endDate
    ) {
        return res.status(400).json({
            message: "Please complete all required fields."
        });
    }

    // Validate email address
    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
        return res.status(400).json({
            message: "Please enter a valid email address."
        });
    }

    // Validate collection location
    if (!locations.includes(location)) {
        return res.status(400).json({
            message: "Please select a valid collection location."
        });
    }

    // Find selected vehicle
    const car = cars.find(
        car => car.id === Number(carId)
    );

    if (!car) {
        return res.status(404).json({
            message: "Vehicle not found."
        });
    }

    // Validate rental dates
    if (
        !isValidDate(startDate) ||
        !isValidDate(endDate)
    ) {
        return res.status(400).json({
            message: "Please select valid rental dates."
        });
    }

    const days = calculateDays(
        startDate,
        endDate
    );

    if (days < 1 || days > 30) {
        return res.status(400).json({
            message: "Rental duration must be between 1 and 30 days."
        });
    }

    // Prevent bookings in the past
    if (startDate < getToday()) {
        return res.status(400).json({
            message: "Collection date cannot be in the past."
        });
    }

    const bookings = readBookings();

    // Check vehicle availability
    const unavailable = bookings.some(
        booking =>
            booking.carId === car.id &&
            booking.status === "Confirmed" &&
            startDate < booking.endDate &&
            endDate > booking.startDate
    );

    if (unavailable) {
        return res.status(409).json({
            message: "This vehicle is unavailable for the selected dates."
        });
    }

    // Create booking
    const newBooking = {
        id: randomUUID(),

        reference:
            "DN-" + randomUUID()
                .slice(0, 8)
                .toUpperCase(),

        carId: car.id,
        carName: car.name,
        image: car.image,

        customerName: customerName.trim(),
        email: email.trim(),
        location,

        startDate,
        endDate,
        days,

        dailyPrice: car.price,
        totalPrice: car.price * days,

        status: "Confirmed",

        createdAt: new Date().toISOString()
    };

    // Save booking
    bookings.push(newBooking);

    saveBookings(bookings);

    res.status(201).json({
        message: "Booking confirmed successfully!",
        booking: newBooking
    });
});

// ========================================
// CANCEL BOOKING
// ========================================

app.delete("/api/bookings/:id", (req, res) => {

    const bookings = readBookings();

    const booking = bookings.find(
        booking => booking.id === req.params.id
    );

    if (!booking) {
        return res.status(404).json({
            message: "Booking not found."
        });
    }

    if (booking.status === "Cancelled") {
        return res.status(400).json({
            message: "This booking is already cancelled."
        });
    }

    booking.status = "Cancelled";

    booking.cancelledAt =
        new Date().toISOString();

    saveBookings(bookings);

    res.json({
        message: "Booking cancelled successfully.",
        booking
    });
});

// ========================================
// ERROR HANDLING
// ========================================

app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        message: "An unexpected server error occurred."
    });
});

// ========================================
// START SERVER
// ========================================

app.listen(PORT, () => {
    console.log(
        `DriveNow server running on port ${PORT}`
    );

    console.log(
        `Vehicle API: http://localhost:${PORT}/api/cars`
    );

    console.log(
        `Booking API: http://localhost:${PORT}/api/bookings`
    );
});
