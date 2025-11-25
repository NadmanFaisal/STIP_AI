What the ML pipeline does:
1. Specify a start date and end date and interval between dates.
2. Download real-time and static data for one day
3. Clean data to remove outliers and data we are not going to need
4. Perform feature selection to create fields needed for model training
5. Upload cleaned and feature selected data to database
6. Repeat steps 2-5 for remaining day until database contains all training data