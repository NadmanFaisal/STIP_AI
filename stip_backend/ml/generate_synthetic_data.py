import pandas as pd
import numpy as np

NUM_SAMPLES = 10000
DELAY_THRESHOLD = 3
OUTPUT_FILE = 'stip_backend/ml/synthetic_logistic_regression_data.csv'

def generate_raw_data():
    data = {}
    
    data['route_short_name'] = np.random.choice(
        ['4', '6', '120', '707', '801'], size=NUM_SAMPLES
    )
    data['direction_id'] = np.random.choice([0, 1], size=NUM_SAMPLES)
    data['stop_sequence'] = np.random.randint(1, 30, size=NUM_SAMPLES)
    
    random_minutes = np.random.randint(0, 24 * 60, size=NUM_SAMPLES)
    base_time = pd.to_datetime('2024-01-01 00:00:00')
    data['arrival_time'] = (base_time + pd.to_timedelta(random_minutes, unit='m')).strftime('%H:%M:%S')

    low_delay = np.random.normal(loc=1.0, scale=1.5, size=int(NUM_SAMPLES * 0.9))
    high_delay = np.random.normal(loc=15.0, scale=7.0, size=int(NUM_SAMPLES * 0.1))

    data['final_delay'] = np.concatenate([low_delay, high_delay])
    data['final_delay'][data['final_delay'] < 0] = 0
    
    np.random.shuffle(data['final_delay'])
    
    return pd.DataFrame(data)


if __name__ == "__main__":
    print(f"Starting synthetic data generation for {NUM_SAMPLES} records.")
    
    raw_df = generate_raw_data()
    print(f"Generated raw data head:\n{raw_df[['arrival_time', 'final_delay']].head()}") 
