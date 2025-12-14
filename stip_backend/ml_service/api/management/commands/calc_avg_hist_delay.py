import sys
import time
import os
import psycopg2

def update_hist_avg_delay():
    start_time = time.time()
    
    # Get connection parameters from environment
    db_host = os.environ.get('DB_HOST', 'localhost')
    db_port = os.environ.get('DB_PORT', '5432')
    db_user = os.environ.get('DB_USER')
    db_password = os.environ.get('DB_PASSWORD')
    db_name = os.environ.get('ML_DB_NAME')
    
    try:
        # Connect to PostgreSQL
        conn = psycopg2.connect(
            host=db_host,
            port=db_port,
            user=db_user,
            password=db_password,
            dbname=db_name
        )
        
        with conn.cursor() as cursor:
            try:
                cursor.execute("""
                    ALTER TABLE bus_data 
                    ADD COLUMN IF NOT EXISTS hist_avg_delay REAL
                """)
                conn.commit()
            except Exception as e:
                print(f"Note: {e}")
                conn.rollback()

            print("Creating index on route_id, route_direction...")
            try:
                cursor.execute("""
                    CREATE INDEX IF NOT EXISTS idx_route_direction 
                    ON bus_data(route_id, route_direction)
                """)
                conn.commit()
            except Exception as e:
                print(f"Index note: {e}")

            print("Calculating historical averages...")

            cursor.execute("""
                UPDATE bus_data
                SET hist_avg_delay = avg_delays.avg_delay
                FROM (
                    SELECT route_id, route_direction, AVG(ground_truth) AS avg_delay
                    FROM bus_data
                    GROUP BY route_id, route_direction
                ) AS avg_delays
                WHERE bus_data.route_id = avg_delays.route_id
                  AND bus_data.route_direction = avg_delays.route_direction
            """)
            
            conn.commit()
        
        conn.close()
        
    except Exception as e:
        print(f"Database error: {e}")
        sys.exit(1)

    elapsed = time.time() - start_time
    print(f"Calculation took {elapsed:.2f} seconds.")

if __name__ == "__main__":
    update_hist_avg_delay()