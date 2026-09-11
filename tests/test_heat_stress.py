import sys
from pathlib import Path
import numpy as np

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
if str(WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKSPACE_ROOT))

from src.health.heat_stress import calculate_thi, classify_thi
from src.live_stream.tracker import CowTrack


def test_thi_classification_boundaries():
    assert classify_thi(67.9)[0] == "normal"
    assert classify_thi(72.0)[0] == "moderate"
    assert classify_thi(84.0)[0] == "emergency"
    assert calculate_thi(32, 75) > 78


def test_cow_summary_reports_heat_risk_when_environment_is_available():
    track = CowTrack(1, [0, 0, 100, 200], 0.9)
    track.set_environment(32, 75)
    keypoints = np.zeros((16, 3), dtype=np.float32)
    keypoints[:, 2] = 0.9
    keypoints[:, 0] = np.linspace(20, 80, 16)
    keypoints[:, 1] = np.linspace(20, 180, 16)
    track.update_pose(keypoints)

    summary = track.get_health_summary()
    assert summary["heat_thi"] is not None
    assert summary["heat_risk_level"] in {"severe", "emergency"}
    assert "heat_stress_risk" in summary["conditions"]
    assert summary["health_status"] == "ALERT_HEAT_STRESS"


def test_cow_summary_does_not_claim_heat_without_environment_reading():
    track = CowTrack(1, [0, 0, 100, 200], 0.9)
    keypoints = np.zeros((16, 3), dtype=np.float32)
    keypoints[:, 2] = 0.9
    track.update_pose(keypoints)

    summary = track.get_health_summary()
    assert summary["heat_risk_level"] == "unknown"
    assert summary["heat_thi"] is None


if __name__ == "__main__":
    test_thi_classification_boundaries()
    test_cow_summary_reports_heat_risk_when_environment_is_available()
    test_cow_summary_does_not_claim_heat_without_environment_reading()
    print("All heat stress tests passed successfully!")
