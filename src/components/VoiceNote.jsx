import { useState, useRef, useEffect } from 'react'
import './VoiceNote.css'

function VoiceNote({ onSend, socket }) {
    const [isRecording, setIsRecording] = useState(false)
    const [recordingTime, setRecordingTime] = useState(0)
    const mediaRecorderRef = useRef(null)
    const audioChunksRef = useRef([])
    const timerRef = useRef(null)

    const MAX_RECORDING_TIME = 10 // seconds

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
        }
    }, [])

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

            const mediaRecorder = new MediaRecorder(stream)
            mediaRecorderRef.current = mediaRecorder
            audioChunksRef.current = []

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data)
                }
            }

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
                const reader = new FileReader()

                reader.onloadend = () => {
                    const base64Audio = reader.result.split(',')[1]
                    onSend(base64Audio, recordingTime)
                }

                reader.readAsDataURL(audioBlob)

                // Stop all tracks
                stream.getTracks().forEach(track => track.stop())
                setRecordingTime(0)
            }

            mediaRecorder.start()
            setIsRecording(true)

            // Start timer
            let time = 0
            timerRef.current = setInterval(() => {
                time += 1
                setRecordingTime(time)

                // Auto-stop at max time
                if (time >= MAX_RECORDING_TIME) {
                    stopRecording()
                }
            }, 1000)

        } catch (error) {
            console.error('Error accessing microphone:', error)
            alert('Could not access microphone. Please grant permission.')
        }
    }

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop()
            setIsRecording(false)

            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
        }
    }

    const cancelRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop())
            setIsRecording(false)
            setRecordingTime(0)

            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
        }
    }

    return (
        <div className="voice-note-controls">
            {!isRecording ? (
                <button
                    className="record-button"
                    onMouseDown={startRecording}
                    onTouchStart={startRecording}
                    title="Hold to record voice note (max 10s)"
                >
                    🎙️
                </button>
            ) : (
                <div className="recording-active">
                    <div className="recording-indicator pulse">
                        ● Recording: {recordingTime}s
                    </div>
                    <button className="stop-button" onClick={stopRecording}>
                        Send
                    </button>
                    <button className="cancel-button" onClick={cancelRecording}>
                        Cancel
                    </button>
                </div>
            )}
        </div>
    )
}

export default VoiceNote
