"""Módulo de carregamento, engenharia de atributos e divisão estratificada dos dados."""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

DATASET_URL = "https://storage.googleapis.com/download.tensorflow.org/data/creditcard.csv"


def load_data(url: str = DATASET_URL) -> pd.DataFrame:
    """Carrega o dataset de transações diretamente da URL pública."""
    return pd.read_csv(url)


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Aplica transformação log1p em Amount para reduzir assimetria da distribuição.

    Usamos np.log1p(x) = log(1 + x) porque existem transações com valor 0.0,
    onde log(0) seria indefinido. A coluna original 'Amount' é removida para
    evitar colinearidade direta com 'Log_Amount'.
    """
    processed = df.copy()
    if "Amount" in processed.columns:
        processed["Log_Amount"] = np.log1p(processed["Amount"])
        processed = processed.drop(columns=["Amount"])
    return processed


def split_data(
    df: pd.DataFrame,
    target_col: str = "Class",
    test_size: float = 0.2,
    random_state: int = 42,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """Divide os dados em treino e teste preservando a proporção de fraudes (stratify)."""
    X = df.drop(columns=[target_col])
    y = df[target_col]
    return train_test_split(
        X,
        y,
        test_size=test_size,
        stratify=y,
        random_state=random_state,
    )
