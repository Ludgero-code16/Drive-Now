
import { Users, Fuel, Settings2 } from "lucide-react";

function CarCard({ car, onSelect }) {
    return (
        <article className="car-card">
            <div className="car-image">
                <img
                    src={car.image}
                    alt={car.name}
                    onError={(event) => {
                        event.currentTarget.style.visibility = "hidden";
                    }}
                />

                <span className="category-badge">
                    {car.category}
                </span>
            </div>

            <div className="car-content">
                <h3>{car.name}</h3>
                <p className="car-brand">{car.brand}</p>

                <div className="car-specs">
                    <span><Users size={17} /> {car.seats} Seats</span>
                    <span><Settings2 size={17} /> {car.transmission}</span>
                    <span><Fuel size={17} /> {car.fuel}</span>
                </div>

                <div className="car-bottom">
                    <div className="car-price">
                        £{car.price}
                        <small> / day</small>
                    </div>

                    <button onClick={() => onSelect(car)}>
                        Rent Now
                    </button>
                </div>
            </div>
        </article>
    );
}

export default CarCard;