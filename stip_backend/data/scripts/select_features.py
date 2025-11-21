import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer

# ==========================================================
# 1. Load Dataset
# ==========================================================
df = pd.read_csv('/Users/vaibhav.puram/Desktop/SEM/Year3/data-intensive-AI/team8/stip_backend/data/raw/static/sl_gtfs/2024-01-01/bus_data_with_delays_2024-01-01.csv')

df.dropna(axis=1, how='all', inplace=True)
df = df[df['final_delay'].notna()]

# ==========================================================
# 2. Target Encoding
# ==========================================================
df['target'] = df['final_delay'].apply(lambda x: 1 if x > 0 else 0)
df.drop(columns=['final_delay'], inplace=True)

# ==========================================================
# 3. Convert Time to Seconds
# ==========================================================
def time_to_seconds(t):
    try:
        h, m, s = map(int, t.split(':'))
        return h*3600 + m*60 + s
    except:
        return np.nan

for col in ['departure_time', 'arrival_time']:
    df[col] = df[col].astype(str).apply(time_to_seconds)

# ==========================================================
# 4. Optimized Feature Engineering (Keep ONLY strong/meaningful predictors)
# ==========================================================

# 4.1 Trip progress
max_stop = df.groupby('trip_id')['stop_sequence'].transform('max')
df['trip_progress'] = df['stop_sequence'] / (max_stop + 1)

# 4.2 Trip delay so far (VERY STRONG FEATURE)
df['trip_avg_delay_so_far'] = df.groupby('trip_id')['target'].transform(lambda x: x.expanding().mean())

# 4.3 Route + stop congestion
rs_map = df.groupby(['route_id','stop_id'])['target'].mean().to_dict()
df['route_stop_congestion'] = df.set_index(['route_id','stop_id']).index.map(rs_map)

# 4.4 Route-direction congestion
rd_map = df.groupby(['route_id','direction_id'])['target'].mean().to_dict()
df['route_direction_congestion'] = df.set_index(['route_id','direction_id']).index.map(rd_map)

# 4.5 Stop delay rate
stop_map = df.groupby('stop_id')['target'].mean().to_dict()
df['stop_delay_rate'] = df['stop_id'].map(stop_map)

# 4.6 Time-window (coarse traffic pattern)
df['time_window_30m'] = df['departure_time'] // 1800

# ==========================================================
# 5. Numerical Columns Only
# ==========================================================
numerical = df.select_dtypes(include=['int64','float64']).columns.tolist()
numerical = [n for n in numerical if n != 'target']

# ==========================================================
# 6. Impute Missing
# ==========================================================
imputer = SimpleImputer(strategy='median')
df[numerical] = imputer.fit_transform(df[numerical])

# ==========================================================
# 7. Scale
# ==========================================================
scaler = StandardScaler()
df[numerical] = scaler.fit_transform(df[numerical])

# ==========================================================
# 8. Correlation
# ==========================================================
corr = df.corr(numeric_only=True)['target'].drop('target').sort_values(ascending=False)

"""
plt.figure(figsize=(10,7))
sns.barplot(x=corr.values, y=corr.index, palette='coolwarm')
plt.title('Correlation with Target')
plt.tight_layout()
plt.show()
"""

# ==========================================================
# 9. Select Features (Threshold 0.05)
# ==========================================================
th = 0.05
selected = corr[abs(corr) > th].index.tolist()

X_selected = df[selected]
y = df['target']

print("Selected:", selected)
print("Top correlations:\n", corr.head(10))

redundant_columns = ["Unnamed: 0", "trip_id", "service_id", "trip_progress", "timepoint", "stop_sequence", "agency_id", "shape_id", "shape_dist_traveled", "direction_id", "stop_lon", "stop_lat", "drop_off_type", "parent_station", "pickup_type", "trip_headsign"]

df = df.drop(columns= [redundant_columns])


