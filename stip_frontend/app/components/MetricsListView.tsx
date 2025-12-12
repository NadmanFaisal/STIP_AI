import React from 'react';

type MetricsListViewProps = {
    modelStats: any[];
}

export default function MetricsListView({modelStats}: MetricsListViewProps) {
    return (
        <div>
            <h2>List of metrics for each model</h2>
            {modelStats.length === 0 && <p>No models found</p>}
            {modelStats.map((m)=> {
                // Only show models that have a current version with metrics
                if (!m.current_version?.metrics) {
                    return (
                        <p key={m.id}>
                            <b>Model Name:</b> {m.name} - <i>No metrics available (model not trained)</i>
                        </p>
                    );
                }
                
                return (
                    <p key={m.id}>
                        <b>Model Name:</b> {m.name}, 
                        Regression Model Accuracy: {Math.round(m.current_version.metrics.regression.tolerance_accuracy * 100)/100}%, 
                        Logistic Model Accuracy: {Math.round(m.current_version.metrics.classification.accuracy * 10000)/100}%
                    </p>
                );
            })}
        </div>
    );
}