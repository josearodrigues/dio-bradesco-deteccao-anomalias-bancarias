"""Testes unitários para o pipeline de detecção de fraudes."""

from __future__ import annotations

import unittest

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

from src.modeling import build_pipeline, evaluate_at_threshold, evaluate_thresholds
from src.preprocessing import engineer_features, split_data


class TestPreprocessing(unittest.TestCase):
    """Testes para engenharia de atributos e divisão estratificada."""

    def test_engineer_features_creates_log_amount_without_mutating_input(self) -> None:
        df = pd.DataFrame({"Time": [0.0, 10.0], "Amount": [0.0, 99.0], "Class": [0, 1]})
        result = engineer_features(df)

        self.assertIn("Log_Amount", result.columns)
        self.assertNotIn("Amount", result.columns)
        self.assertIn("Amount", df.columns)
        self.assertAlmostEqual(result.loc[0, "Log_Amount"], 0.0)
        self.assertAlmostEqual(result.loc[1, "Log_Amount"], np.log1p(99.0))

    def test_split_data_preserves_stratification(self) -> None:
        n_samples = 100
        df = pd.DataFrame(
            {
                "V1": np.linspace(0, 1, n_samples),
                "Log_Amount": np.linspace(1, 5, n_samples),
                "Class": [1] * 10 + [0] * 90,
            }
        )
        X_train, X_test, y_train, y_test = split_data(df, test_size=0.2, random_state=42)

        self.assertEqual(len(X_train), 80)
        self.assertEqual(len(X_test), 20)
        self.assertAlmostEqual(y_train.mean(), 0.10)
        self.assertAlmostEqual(y_test.mean(), 0.10)


class TestModeling(unittest.TestCase):
    """Testes para métricas, limiares e execução do pipeline."""

    def test_evaluate_at_threshold_metrics(self) -> None:
        y_true = np.array([0, 0, 1, 1])
        y_proba = np.array([0.1, 0.4, 0.35, 0.8])

        metrics_05 = evaluate_at_threshold(y_true, y_proba, threshold=0.5)
        self.assertEqual(metrics_05["tp"], 1)
        self.assertEqual(metrics_05["fn"], 1)
        self.assertAlmostEqual(metrics_05["recall"], 0.5)

        metrics_03 = evaluate_at_threshold(y_true, y_proba, threshold=0.3)
        self.assertEqual(metrics_03["tp"], 2)
        self.assertEqual(metrics_03["fp"], 1)
        self.assertAlmostEqual(metrics_03["recall"], 1.0)

    def test_evaluate_thresholds_returns_expected_length(self) -> None:
        y_true = np.array([0, 1, 0, 1])
        y_proba = np.array([0.2, 0.7, 0.4, 0.9])
        results = evaluate_thresholds(y_true, y_proba, thresholds=[0.3, 0.5, 0.7])
        self.assertEqual(len(results), 3)
        self.assertEqual([r["threshold"] for r in results], [0.3, 0.5, 0.7])

    def test_build_pipeline_fit_and_predict_proba(self) -> None:
        rng = np.random.default_rng(42)
        X = pd.DataFrame(rng.normal(size=(60, 4)), columns=["V1", "V2", "V3", "Log_Amount"])
        y = pd.Series([0] * 50 + [1] * 10)

        pipeline = build_pipeline(LogisticRegression(max_iter=200, random_state=42))
        pipeline.fit(X, y)
        proba = pipeline.predict_proba(X)[:, 1]

        self.assertEqual(proba.shape, (60,))
        self.assertTrue(np.all((proba >= 0.0) & (proba <= 1.0)))


if __name__ == "__main__":
    unittest.main()
