.di-live-row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-width: 0;
}
.di-live-row.is-undo .di-undo-slot {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    border-radius: 9999px;
}
.di-live-row.is-celebrate {
    padding: 4px 10px;
    border-radius: 9999px;
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.28), rgba(245, 158, 11, 0.22));
    border: 1px solid rgba(110, 231, 183, 0.55);
    box-shadow: 0 0 18px rgba(16, 185, 129, 0.28);
    animation: diCelebratePop 320ms cubic-bezier(0.22, 1, 0.36, 1);
}
.di-celebrate-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #34d399;
    flex-shrink: 0;
}
.di-celebrate-label {
    flex: 1 1 auto;
    min-width: 0;
    font-size: 12px;
    font-weight: 800;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.di-celebrate-pill {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 2px 7px;
    border-radius: 9999px;
    background: rgba(16, 185, 129, 0.35);
    flex-shrink: 0;
}
.dynamic-island.glow-emerald {
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(52, 211, 153, 0.45), 0 0 24px rgba(16, 185, 129, 0.32);
}
@keyframes diCelebratePop {
    0% { transform: scale(0.95); opacity: 0.4; }
    100% { transform: scale(1); opacity: 1; }
}
