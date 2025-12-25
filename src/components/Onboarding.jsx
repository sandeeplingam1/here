import { useState, useEffect } from 'react';
import './Onboarding.css';

const Onboarding = ({ onComplete }) => {
    const [step, setStep] = useState(0);
    const [isExiting, setIsExiting] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (step < 2) {
                setStep(s => s + 1);
            }
        }, 2500); // 2.5s per line

        return () => clearTimeout(timer);
    }, [step]);

    const handleEnter = () => {
        setIsExiting(true);
        setTimeout(onComplete, 800); // Wait for exit animation
    };

    return (
        <div className={`onboarding-container ${isExiting ? 'fade-out' : ''}`}>
            <div className="onboarding-content">
                <p className={`line ${step >= 0 ? 'visible' : ''}`}>
                    here, there is no history.
                </p>
                <p className={`line ${step >= 1 ? 'visible' : ''}`}>
                    no likes. no performance.
                </p>
                <p className={`line ${step >= 2 ? 'visible' : ''}`}>
                    just presence.
                </p>
                <div className={`usage-guide ${step >= 3 ? 'visible' : ''}`}>
                    <p>6 people per moment.</p>
                    <p>messages fade.</p>
                    <p>silence is shared.</p>
                </div>

                <div className={`onboarding-actions ${step >= 3 ? 'visible' : ''}`}>
                    <button className="enter-button" onClick={onEnter}>
                        i am here
                    </button>
                    <button className="sky-button" onClick={onViewSky}>
                        look up ✨
                    </button>
                    <button className="earth-button" onClick={onViewEchoes}>
                        look down 🌍
                    </button>

                </div>
            </div>
        </div>
    );
};

export default Onboarding;
