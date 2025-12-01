import React from 'react';

type MetricsListViewProps = {
    modelStats: any[];
}

export default function MetricsListView({modelStats}: MetricsListViewProps) {
    return (
        <div>
            <h2>List of metrics for each model</h2>
            {modelStats.length === 0 && <p>No models found</p>}
            {modelStats.map((m)=> (
                <p key={m.id}>
                    Model Name: {m.name}, Regression Model Accuracy: {m.current_version.metrics.regression.tolerance_accuracy}, Logistic Model Accuracy: {m.current_version.metrics.classification.accuracy}
                </p>
            ))}
        </div>
    );
}
