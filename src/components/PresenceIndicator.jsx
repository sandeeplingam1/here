function PresenceIndicator({ presence }) {
    const isFamiliar = presence.familiarityLevel !== 'new'

    return (
        <span
            className={`presence-dot ${isFamiliar ? 'familiar' : ''}`}
            title={presence.familiarityLevel}
        />
    )
}

export default PresenceIndicator
