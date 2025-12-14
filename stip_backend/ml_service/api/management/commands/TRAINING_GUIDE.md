# Local ML Model Training Guide

This guide explains how to train ML models locally with unlimited data and deploy them to the Kubernetes cluster.

## Why Train Locally?

- **No memory constraints**: Train on full dataset instead of 1M row limit in Kubernetes
- **Faster iterations**: Use your local machine's resources
- **Better models**: More training data = better predictions

## Prerequisites

1. **Port-forward to Kubernetes PostgreSQL** (keep running in a separate terminal):
   ```bash
   kubectl port-forward deployment/postgres 5433:5432
   ```

2. **Set environment variables** to connect to Kubernetes database:
   ```bash
   export DB_HOST=localhost
   export DB_PORT=5433
   export DB_USER=stipadmin
   export DB_PASSWORD=<password>
   export ML_DB_NAME=stip_ml
   ```

## Training & Deployment

Run the all-in-one script from the `ml_service/` directory:

```bash
cd stip_backend/ml_service
python train_and_upload.py --model-name my_model_name --max-rows unlimited
```

This will:
1. Train models locally with all available data
2. Register the model in the Kubernetes database
3. Upload model artifacts to the ml-service persistent volume
4. Make the model available in the frontend

## Options

- `--model-name`: Name for your model (required)
- `--max-rows`: 
  - `unlimited` - Use all data (recommended for local training)
  - `default` - Use 1M rows (Kubernetes default)
  - `5000000` - Custom number
- `--model-version`: Version number (default: 1.0)
- `--skip-training`: Only upload existing artifacts (skip training)

## Examples

```bash
# Train with unlimited data (recommended)
python train_and_upload.py --model-name production_v1 --max-rows unlimited

# Train with custom row limit
python train_and_upload.py --model-name test_5m --max-rows 5000000

# Re-upload existing model without retraining
python train_and_upload.py --model-name production_v1 --skip-training
```

## After Training

1. **Restart ml-service**:
   ```bash
   kubectl rollout restart deployment ml-service
   ```

2. **Check the frontend** at http://34.88.58.9
   - Navigate to the Models page
   - Your model should appear in the list
   - Set it as the active model for predictions

## Verification

Check if model is registered:
```bash
kubectl exec -it deployment/postgres -- psql -U stipadmin -d stip_ml -c \
  "SELECT name, created_at FROM api_mlmodel ORDER BY created_at DESC LIMIT 5;"
```

Check if files are uploaded:
```bash
kubectl exec -it deployment/ml-service -- ls -lah /app/ml_artifacts/YOUR_MODEL_NAME/v10/models/
```

## Troubleshooting

**"Model directory not found"**
- Make sure you're in the `ml_service/` directory when running the script
- Check that `ml_artifacts/YOUR_MODEL_NAME/v10/` exists after training

**"Connection refused" to database**
- Verify port-forward is running: `kubectl port-forward deployment/postgres 5433:5432`
- Check environment variables are set correctly

**Model doesn't appear in frontend**
- Restart ml-service: `kubectl rollout restart deployment ml-service`
- Check database: Model and version should both exist
- Check files: Model files should be in `/app/ml_artifacts/MODEL_NAME/v10/models/`

## Files Involved

- `train_and_upload.py` - Main script (in `ml_service/`)
- `api/management/commands/train_local.py` - Django management command
- `api/model_training/xgmodels.py` - Training logic
- `api/model_training/training_wrapper.py` - Wrapper functions

## Architecture

```
Local Machine                    Kubernetes Cluster
┌──────────────┐                ┌─────────────────┐
│              │  Port-forward  │   PostgreSQL    │
│  Training    ├───────────────►│   (Database)    │
│  Script      │  :5433→:5432   │                 │
│              │                └─────────────────┘
│              │                         │
│              │  Register model         │
│              │  & version              │
│              │                         ▼
│  Model       │                ┌─────────────────┐
│  Artifacts   │  kubectl cp    │   ml-service    │
│  (local)     ├───────────────►│   (Pod + PV)    │
└──────────────┘                └─────────────────┘
                                         │
                                         ▼
                                 ┌─────────────────┐
                                 │    Frontend     │
                                 │  (Model List)   │
                                 └─────────────────┘
```