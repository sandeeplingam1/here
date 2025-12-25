import './LandingScreen.css'

function LandingScreen({ presenceCount, onJoin }) {
    return (
        <div className="landing-screen">
            <div className="landing-content fade-in">
                {presenceCount > 0 ? (
                    <>
                        <p className="presence-text">
                            {presenceCount === 1 ? 'Someone is here.' : 'Some people are here.'}
                        </p>
                        <div className="presence-dots">
                            {Array.from({ length: Math.min(presenceCount, 8) }).map((_, i) => (
                                <span key={i} className="presence-dot" style={{ animationDelay: `${i * 0.2}s` }} />
                            ))}
                            {presenceCount > 8 && (
                                <span className="more-count">+{presenceCount - 8}</span>
                            )}
                        </div>
                    </>
                ) : (
                    <p className="presence-text empty">No one else is here right now.</p>
                )}

                <button
                    className="join-button"
                    onClick={onJoin}
                >
                    enter
                </button>
            </div>
        </div>
    )
}

export default LandingScreen
