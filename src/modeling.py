"""Módulo de construção de pipelines, balanceamento e avaliação orientada a fraude."""

from __future__ import annotations

import numpy as np
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from imblearn.under_sampling import RandomUnderSampler
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier


def build_pipeline(model: object, sampler: object | None = None) -> ImbPipeline:
    """Cria um Pipeline com StandardScaler e balanceamento opcional.

    Usar imblearn.pipeline.Pipeline garante que o scaler e o sampler
    sejam ajustados apenas nos dados de treino de cada fold, evitando data leakage.
    """
    steps: list[tuple[str, object]] = [("scaler", StandardScaler())]
    if sampler is not None:
        steps.append(("sampler", sampler))
    steps.append(("model", model))
    return ImbPipeline(steps=steps)


def get_candidate_models(random_state: int = 42) -> dict[str, object]:
    """Retorna os modelos candidatos sem ponderação interna para isolar o efeito do sampler."""
    return {
        "LogisticRegression": LogisticRegression(
            max_iter=1000,
            random_state=random_state,
        ),
        "RandomForest": RandomForestClassifier(
            n_estimators=100,
            n_jobs=-1,
            random_state=random_state,
        ),
        "XGBoost": XGBClassifier(
            n_estimators=150,
            max_depth=4,
            learning_rate=0.1,
            eval_metric="logloss",
            n_jobs=-1,
            random_state=random_state,
        ),
    }


def get_samplers(random_state: int = 42) -> dict[str, object | None]:
    """Retorna as estratégias de balanceamento para comparação."""
    return {
        "Original": None,
        "Undersampling": RandomUnderSampler(random_state=random_state),
        "SMOTE": SMOTE(random_state=random_state),
    }


def evaluate_at_threshold(
    y_true: np.ndarray,
    y_proba: np.ndarray,
    threshold: float = 0.5,
) -> dict[str, float | int]:
    """Calcula métricas focadas na classe de fraude para um limiar específico."""
    y_pred = (np.asarray(y_proba) >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()

    return {
        "threshold": round(float(threshold), 2),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_proba)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_proba)), 4),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
    }


def evaluate_thresholds(
    y_true: np.ndarray,
    y_proba: np.ndarray,
    thresholds: list[float] | None = None,
) -> list[dict[str, float | int]]:
    """Avalia o modelo em múltiplos limiares para análise de trade-off e dashboard."""
    if thresholds is None:
        thresholds = [round(0.05 * i, 2) for i in range(1, 20)]
    return [evaluate_at_threshold(y_true, y_proba, t) for t in thresholds]
