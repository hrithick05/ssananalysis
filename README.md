# Online Learning Progress Tracker

A four-page interactive learning analytics dashboard implemented from `BUILD_GUIDE.md`.

## Live dashboard

Once the GitHub Pages deployment workflow completes, open:

https://hrithick05.github.io/ssananalysis/

Every push to `main` redeploys the site automatically. The deployment includes only the website and its four CSV data files; Power BI and workbook files are not included in the Pages site.

## Deploy with Netlify

1. Sign in at [Netlify](https://app.netlify.com/) and choose **Add new site → Import an existing project**.
2. Connect GitHub and select `hrithick05/ssananalysis`.
3. Keep the default branch (`main`) and deploy. Netlify reads `netlify.toml`, copies the dashboard and CSV files into `public`, and publishes that directory.

Future pushes to `main` trigger a new Netlify deployment. The published site contains only the web dashboard and its CSV inputs.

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

