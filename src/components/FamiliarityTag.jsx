import './FamiliarityTag.css'

const FAMILIARITY_LABELS = {
    new: null,
    seen: 'seen before',
    familiar: 'familiar presence',
    close: 'often here together'
}

function FamiliarityTag({ level }) {
    const label = FAMILIARITY_LABELS[level]

    if (!label) return null

    return (
        <span className="familiarity-tag">
            {label}
        </span>
    )
}

export default FamiliarityTag
