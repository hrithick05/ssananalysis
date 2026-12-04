# Online Learning Progress Tracker

A four-page interactive learning analytics dashboard implemented from `BUILD_GUIDE.md`.

## Run locally

```powershell
cd C:\Users\hrith\Downloads\datatabele
python -m http.server 8080
```

Open `http://localhost:8080`.

## Dashboard pages

- **Overview:** KPI cards, enrollment status, and category breakdown.
- **Learner Progress:** learner table, top learners, and departmental completion.
- **Course Analysis:** platform performance, ratings, free/paid share, and workload/dropout analysis.
- **Study Habits:** monthly hours, departmental hours, and category completion duration.

Department, learner year, and platform filters update every page.

## Power BI assets

Open `LearningTracker.pbip` in Power BI Desktop. It contains the four-table data model and local CSV data sources.

The guide's DAX measures and Power Query steps are included in `power-bi/` for direct use in Power BI Desktop.

Individual CSV connection shortcuts are available as `Learners.pbids`, `Courses.pbids`, `Enrollments.pbids`, and `StudyLog.pbids`.

## Data

The data is synthetic. The dashboard reads `Learners.csv`, `Courses.csv`, `Enrollments.csv`, and `StudyLog.csv`.

# ssananalysis

