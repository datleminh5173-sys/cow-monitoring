"""
Script khoi chay mo phong vat ly 3D MuJoCo cho he thong Cow Monitoring & Digital Twin.
Ho tro ca 2 che do:
  1. Giao dien goc (Native Interactive Viewer): Day du thanh cong cu, play/pause, camera, reset.
  2. Che do dieu khien dong (Gait Locomotion Controller): Dieu khien nhip buoc 4 chan tu dong.
"""

import argparse
import math
import os
import sys
import time

# Thiet lap UTF-8 tren Windows console
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

try:
    import mujoco
    import mujoco.viewer
except ImportError:
    print("[ERROR] Thu vien MuJoCo chua duoc cai dat!")
    print("Vui long chay: pip install mujoco")
    sys.exit(1)


def generate_trot_gait(t: float, speed: float = 1.0):
    """
    Tao goc dieu khien cho cac khop chan bo theo chu ky Trot Gait.
    """
    omega = 2.0 * math.pi * speed
    p1 = omega * t
    p2 = omega * t + math.pi

    return {
        "fl_hip_act": 0.22 * math.sin(p1),
        "fl_knee_act": -0.25 + 0.2 * max(0.0, math.sin(p1)),
        "fl_ankle_act": 0.05 * math.sin(p1),
        "fr_hip_act": 0.22 * math.sin(p2),
        "fr_knee_act": -0.25 + 0.2 * max(0.0, math.sin(p2)),
        "fr_ankle_act": 0.05 * math.sin(p2),
        "rl_hip_act": 0.22 * math.sin(p2),
        "rl_knee_act": 0.3 - 0.2 * max(0.0, math.sin(p2)),
        "rl_ankle_act": 0.05 * math.sin(p2),
        "rr_hip_act": 0.22 * math.sin(p1),
        "rr_knee_act": 0.3 - 0.2 * max(0.0, math.sin(p1)),
        "rr_ankle_act": 0.05 * math.sin(p1),
        "neck_pitch_act": 0.06 * math.sin(p1 * 0.5),
        "neck_yaw_act": 0.0,
    }


def main():
    parser = argparse.ArgumentParser(description="MuJoCo Cow Monitoring Simulation")
    parser.add_argument(
        "--model",
        type=str,
        default="models/simulation/cow_quadruped.xml",
        help="Duong dan toi file MJCF XML",
    )
    parser.add_argument(
        "--gait",
        action="store_true",
        help="Kich hoat bo dieu khien buoc di tu dong (Trot Gait)",
    )
    args = parser.parse_args()

    model_path = args.model
    if not os.path.exists(model_path):
        # Tim kiem tuong doi theo thu muc goc
        alt_path = os.path.join(os.path.dirname(__file__), "..", model_path)
        if os.path.exists(alt_path):
            model_path = alt_path
        elif os.path.exists("test_model.xml"):
            model_path = "test_model.xml"
        else:
            print(f"[ERROR] Khong tim thay file mo hinh: {args.model}")
            sys.exit(1)

    print("=================================================================")
    print("   TH TRUE MILK / SUMO ROBOTIC - MUJOCO 3D DIGITAL TWIN")
    print("=================================================================")
    print(f"[*] Model XML : {model_path}")

    model = mujoco.MjModel.from_xml_path(model_path)
    data = mujoco.MjData(model)

    print(f"[*] DoF (Bac tu do): {model.nv}")
    print(f"[*] Dong co (Actuators): {model.nu}")
    print(f"[*] Trong luc: {model.opt.gravity}")
    print("-----------------------------------------------------------------")
    print(" PHIM TAT TREN CUA SO 3D:")
    print("   - SPACE     : Play / Pause mo phong")
    print("   - BACKSPACE : Reset ve vi tri ban dau")
    print("   - Chuot trai: Xoay goc nhin 3D")
    print("   - Chuot phai: Zoom phong to / thu nho")
    print("   - Cuon chuot: Di chuyen camera")
    print("   - Tab       : An / Hien thanh cong cu ben trai & phai")
    print("-----------------------------------------------------------------")
    print("[*] Dang khoi dong cua so 3D MuJoCo...")

    if args.gait and model.nu > 0:
        print("[*] Che do: Buoc di tu dong (Trot Gait Generator)")
        actuator_map = {}
        for i in range(model.nu):
            name = mujoco.mj_id2name(model, mujoco.mjtObj.mjOBJ_ACTUATOR, i)
            if name:
                actuator_map[name] = i

        with mujoco.viewer.launch_passive(model, data) as viewer:
            while viewer.is_running():
                step_start = time.time()
                targets = generate_trot_gait(data.time, speed=1.0)
                for act_name, val in targets.items():
                    if act_name in actuator_map:
                        data.ctrl[actuator_map[act_name]] = val

                mujoco.mj_step(model, data)
                viewer.sync()

                dt = model.opt.timestep - (time.time() - step_start)
                if dt > 0:
                    time.sleep(dt)
    else:
        # Che do mac dinh: Native Interactive Viewer day du tinh nang
        mujoco.viewer.launch(model, data)

    print("\n[*] Cua so mo phong da dong.")


if __name__ == "__main__":
    main()
