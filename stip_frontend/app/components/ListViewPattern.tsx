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
                    Model Name: {m.name}, Model Version: {m.current_version.version}, Model Creation Date: {m.current_version.created_at} 
                </p>
            ))}
        </div>
    );
}
