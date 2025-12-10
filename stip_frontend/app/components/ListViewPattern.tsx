import React from 'react';

type ListViewPatternProps = {
    models: any[];
}

export default function ListViewPattern({models}: ListViewPatternProps) {
    return (
        <div>
            <h2>List of All Models</h2>
            {models.length === 0 && <p>No models found</p>}
            {models.map((m)=> (
                <p key={m.id}>
                    <b>Model Name:</b> {m.name}, 
                    Model Version: {m.current_version?.version ?? "No version"}, 
                    Model Creation Time: {m.current_version?.created_at ?? m.created_at} 
                </p>
            ))}
        </div>
    );
}