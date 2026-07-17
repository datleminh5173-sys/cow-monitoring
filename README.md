# Cow Monitoring

YOLO pose training project for cattle. The prepared dataset is `pose_dataset.zip` and the Colab workflow is in `notebooks/train_cow_pose_colab.ipynb`.

For local training after extracting the dataset:

```bash
pip install -r requirements.txt
python -m src.pose.train_pose --model models/pretrained/yolo26n-pose.pt --data data/pose/data.yaml --epochs 150 --device 0
```
