"""
TamperSense — XGBoost Multiclass Fraud Classifier Training

Reads features_dataset.csv and trains:
  1. Binary classifier: fraud vs genuine (backward compatible)
  2. Multiclass classifier: genuine/low/medium/high/critical risk levels
  3. Multi-label classifiers: per-category fraud detection

Outputs:
  - fraud_model.pkl / fraud_model.json (binary, backward compatible)
  - risk_model.pkl / risk_model.json (multiclass risk level)
  - training_report.txt

Usage:
  pip install pandas scikit-learn xgboost
  python training/train_model.py
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (
    classification_report, confusion_matrix,
    accuracy_score, roc_auc_score
)
from xgboost import XGBClassifier
import joblib
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(SCRIPT_DIR, 'features_dataset.csv')
MODEL_DIR = os.path.join(SCRIPT_DIR, '..', 'models')
REPORT_PATH = os.path.join(SCRIPT_DIR, 'training_report.txt')

# Model paths
MODEL_PKL = os.path.join(MODEL_DIR, 'fraud_model.pkl')
MODEL_JSON = os.path.join(MODEL_DIR, 'fraud_model.json')
RISK_MODEL_PKL = os.path.join(MODEL_DIR, 'risk_model.pkl')
RISK_MODEL_JSON = os.path.join(MODEL_DIR, 'risk_model.json')

RISK_LABELS = ['Genuine', 'Low', 'Medium', 'High', 'Critical']
FRAUD_CATEGORIES = [
    'financial', 'identity', 'registry', 'temporal',
    'logical', 'metadata', 'semantic', 'formatting'
]

def get_feature_cols(df):
    """Get feature columns (everything except label columns)."""
    label_cols = ['label', 'risk_level', 'anomaly_count', 'is_adversarial']
    label_cols += [f'cat_{c}' for c in FRAUD_CATEGORIES]
    return [c for c in df.columns if c not in label_cols]


def train_binary_model(df, feature_cols, report_lines):
    """Train binary fraud/genuine classifier (backward compatible)."""
    print('\n' + '=' * 60)
    print('PHASE 1: Binary Classifier (Fraud vs Genuine)')
    print('=' * 60)

    X = df[feature_cols].values
    y = df['label'].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f'Split: {len(X_train)} train, {len(X_test)} test')

    model = XGBClassifier(
        n_estimators=150, max_depth=5, learning_rate=0.1,
        objective='binary:logistic', eval_metric='logloss',
        use_label_encoder=False, random_state=42,
        scale_pos_weight=(y == 0).sum() / max((y == 1).sum(), 1)
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]

    accuracy = accuracy_score(y_test, y_pred)
    auc = roc_auc_score(y_test, y_proba)
    report = classification_report(y_test, y_pred, target_names=['Genuine', 'Fraud'])
    cm = confusion_matrix(y_test, y_pred)

    print(f'Accuracy: {accuracy:.4f}')
    print(f'AUC-ROC:  {auc:.4f}')
    print(f'\n{report}')
    print(f'Confusion Matrix:\n{cm}')

    cv_scores = cross_val_score(model, X, y, cv=5, scoring='accuracy')
    print(f'5-Fold CV: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})')

    importance = model.feature_importances_
    feat_imp = sorted(zip(feature_cols, importance), key=lambda x: x[1], reverse=True)
    print('\nTop 10 Feature Importance:')
    for feat, imp in feat_imp[:10]:
        print(f'  {feat:35s} {imp:.4f}')

    # Save
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(model, MODEL_PKL)
    model.save_model(MODEL_JSON)
    print(f'\nBinary model saved: {MODEL_PKL}')

    report_lines.append('BINARY CLASSIFIER (Fraud vs Genuine)')
    report_lines.append('=' * 50)
    report_lines.append(f'Accuracy: {accuracy:.4f}')
    report_lines.append(f'AUC-ROC: {auc:.4f}')
    report_lines.append(f'5-Fold CV: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})')
    report_lines.append(f'\n{report}')
    report_lines.append(f'Confusion Matrix:\n{cm}')
    report_lines.append('\nFeature Importance:')
    for feat, imp in feat_imp:
        report_lines.append(f'  {feat:35s} {imp:.4f}')

    return model


def train_risk_model(df, feature_cols, report_lines):
    """Train multiclass risk-level classifier."""
    if 'risk_level' not in df.columns:
        print('\n⚠️ risk_level column not found — skipping multiclass training')
        return None

    print('\n' + '=' * 60)
    print('PHASE 2: Multiclass Risk Level Classifier')
    print('=' * 60)

    X = df[feature_cols].values
    y = df['risk_level'].values

    # Check class distribution
    unique, counts = np.unique(y, return_counts=True)
    print('Risk Level Distribution:')
    for u, c in zip(unique, counts):
        label = RISK_LABELS[int(u)] if int(u) < len(RISK_LABELS) else f'Unknown({u})'
        print(f'  {label}: {c}')

    if len(unique) < 2:
        print('⚠️ Need at least 2 risk levels for multiclass training')
        return None

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = XGBClassifier(
        n_estimators=200, max_depth=6, learning_rate=0.08,
        objective='multi:softprob', num_class=5,
        eval_metric='mlogloss',
        use_label_encoder=False, random_state=42
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)

    # Filter target_names to only include labels present in test set
    present_labels = sorted(np.unique(np.concatenate([y_test, y_pred])))
    target_names = [RISK_LABELS[int(i)] for i in present_labels if int(i) < len(RISK_LABELS)]
    report = classification_report(y_test, y_pred, labels=present_labels, target_names=target_names)
    cm = confusion_matrix(y_test, y_pred, labels=present_labels)

    print(f'Accuracy: {accuracy:.4f}')
    print(f'\n{report}')
    print(f'Confusion Matrix:\n{cm}')

    cv_scores = cross_val_score(model, X, y, cv=5, scoring='accuracy')
    print(f'5-Fold CV: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})')

    # Save
    joblib.dump(model, RISK_MODEL_PKL)
    model.save_model(RISK_MODEL_JSON)
    print(f'\nRisk model saved: {RISK_MODEL_PKL}')

    report_lines.append('\n\nMULTICLASS RISK LEVEL CLASSIFIER')
    report_lines.append('=' * 50)
    report_lines.append(f'Accuracy: {accuracy:.4f}')
    report_lines.append(f'5-Fold CV: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})')
    report_lines.append(f'\n{report}')
    report_lines.append(f'Confusion Matrix:\n{cm}')

    return model


def main():
    print('TamperSense — XGBoost Training Pipeline (Multiclass)')
    print('=' * 60)

    if not os.path.exists(DATASET_PATH):
        print(f'Dataset not found: {DATASET_PATH}')
        print('Run: node training/generateDataset.js && node training/renderPDFs.js && node training/buildDataset.js')
        return

    df = pd.read_csv(DATASET_PATH)
    print(f'\nLoaded: {len(df)} rows, {len(df.columns)} columns')

    # Show distribution
    if 'label' in df.columns:
        print(f'Genuine (0): {(df["label"] == 0).sum()}')
        print(f'Fraud (1):   {(df["label"] == 1).sum()}')

    if 'risk_level' in df.columns:
        print('\nRisk Level Distribution:')
        for i, name in enumerate(RISK_LABELS):
            count = (df['risk_level'] == i).sum()
            if count > 0:
                print(f'  {name}: {count}')

    if 'is_adversarial' in df.columns:
        adv_count = (df['is_adversarial'] == 1).sum()
        print(f'\nAdversarial Genuine: {adv_count}')

    feature_cols = get_feature_cols(df)
    print(f'\nFeature columns ({len(feature_cols)}): {feature_cols}')

    report_lines = []
    report_lines.append(f'TamperSense Training Report')
    report_lines.append(f'Dataset: {len(df)} rows, {len(feature_cols)} features')
    report_lines.append(f'Generated: {pd.Timestamp.now()}\n')

    # Phase 1: Binary
    train_binary_model(df, feature_cols, report_lines)

    # Phase 2: Multiclass risk
    train_risk_model(df, feature_cols, report_lines)

    # Save report
    with open(REPORT_PATH, 'w') as f:
        f.write('\n'.join(report_lines))
    print(f'\n[REPORT] Report saved: {REPORT_PATH}')
    print('\n[DONE] Training complete!')


if __name__ == '__main__':
    main()
