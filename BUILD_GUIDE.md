# Online Learning Progress Tracker (SharePoint + Power BI)

## 1. SharePoint setup
1. Create a SharePoint site (Team site) named **Learning Tracker**.
2. For each sheet in `LearningTracker_Data.xlsx` (Learners, Courses, Enrollments, StudyLog):
   Site contents -> New -> List -> **From Excel** -> upload the file -> pick the table -> Create.
3. After import, set column types: dates -> *Date only*, numbers -> *Number*, Status / Department / Platform / Category -> *Choice*.
4. Optional: change `LearnerID` and `CourseID` in Enrollments to *Lookup* columns pointing at Learners and Courses.
5. Add column formatting for Status (green = Completed, blue = In Progress, grey = Not Started, red = Dropped).

## 2. Power BI Desktop: connect
Get Data -> **SharePoint Online List** -> paste site URL -> choose implementation **2.0** -> tick the 4 lists -> Transform Data.

## 3. Power Query steps (for each table)
- Remove SharePoint system columns you do not need (keep only the real data columns).
- Set data types: dates = Date, CompletionPct / TotalHours / HoursSpent / Rating = Decimal, IDs = Text.
- Rename tables: Learners, Courses, Enrollments, StudyLog.

## 4. Date table (Modeling -> New table)
```DAX
Date =
ADDCOLUMNS (
    CALENDAR ( DATE ( 2026, 1, 1 ), DATE ( 2026, 12, 31 ) ),
    "Year", YEAR ( [Date] ),
    "Month No", MONTH ( [Date] ),
    "Month", FORMAT ( [Date], "MMM" )
)
```
Mark it as a date table. Sort `Month` by `Month No`.

## 5. Relationships (Model view)
| From (one) | To (many) | Active |
|---|---|---|
| Learners[LearnerID] | Enrollments[LearnerID] | Yes |
| Courses[CourseID] | Enrollments[CourseID] | Yes |
| Enrollments[EnrollmentID] | StudyLog[EnrollmentID] | Yes |
| Date[Date] | StudyLog[LogDate] | Yes |
| Date[Date] | Enrollments[EnrollDate] | **No** (inactive, avoids ambiguous paths) |

## 6. DAX measures
```DAX
Total Enrollments = COUNTROWS ( Enrollments )

Active Learners = DISTINCTCOUNT ( Enrollments[LearnerID] )

Completed Courses =
CALCULATE ( COUNTROWS ( Enrollments ), Enrollments[Status] = "Completed" )

Completion Rate % = DIVIDE ( [Completed Courses], [Total Enrollments] )

Dropout Rate % =
DIVIDE (
    CALCULATE ( COUNTROWS ( Enrollments ), Enrollments[Status] = "Dropped" ),
    [Total Enrollments]
)

Certificates Earned =
CALCULATE ( COUNTROWS ( Enrollments ), Enrollments[CertificateEarned] = "Yes" )

Total Study Hours = SUM ( StudyLog[HoursSpent] )

Avg Hours per Learner = DIVIDE ( [Total Study Hours], [Active Learners] )

Avg Rating = AVERAGE ( Enrollments[Rating] )

Avg Days to Complete =
AVERAGEX (
    FILTER ( Enrollments, Enrollments[Status] = "Completed" ),
    DATEDIFF ( Enrollments[EnrollDate], Enrollments[CompletedDate], DAY )
)

Hours YTD = CALCULATE ( [Total Study Hours], DATESYTD ( 'Date'[Date] ) )

Hours Previous Month =
CALCULATE ( [Total Study Hours], DATEADD ( 'Date'[Date], -1, MONTH ) )

Hours MoM % =
DIVIDE ( [Total Study Hours] - [Hours Previous Month], [Hours Previous Month] )

Free Course Share % =
DIVIDE (
    CALCULATE ( COUNTROWS ( Enrollments ), Courses[IsFree] = "Yes" ),
    [Total Enrollments]
)
```

## 7. Dashboard pages
1. **Overview**: cards (Total Enrollments, Completion Rate %, Certificates Earned, Total Study Hours, Avg Rating); donut of Status; bar of Category by enrollments; slicers for Department, Year, Platform.
2. **Learner Progress**: table of learners with completed courses, hours, and avg completion; bar of top 10 learners by hours; Department vs Completion Rate %.
3. **Course Analysis**: bar of Platform by Completion Rate %; Course by Avg Rating; scatter of TotalHours vs Dropout Rate %; Free vs Paid comparison.
4. **Study Habits**: line chart of Hours by Month (with Hours MoM %); column of Hours by Department; Avg Days to Complete by Category.

Extras that impress: drill-through from a Course to its learners, tooltip page, bookmarks to toggle Free/Paid, and a custom theme.

## 8. README template for GitHub
```
# Online Learning Progress Tracker
SharePoint + Power BI dashboard that tracks learner enrollments, course completion, study hours, and certificates.

## Architecture
SharePoint lists (Learners, Courses, Enrollments, StudyLog) -> Power BI (Power Query, star schema, DAX) -> 4-page dashboard.

## Key measures
Completion Rate %, Dropout Rate %, Avg Days to Complete, Hours YTD, Hours MoM %

## Data
All data is synthetic, generated for demonstration. No real student information is used.

## Screenshots
(add 4 dashboard screenshots)

## Tools
SharePoint Online, Power BI Desktop, Power Query, DAX
```

## 9. Email (send before 7pm)
Subject: `<4digitRegnum>-<YourName>-VCET-CSE`

> Good afternoon,
> Acknowledging the message. Please find my resume attached, along with my Power BI and SharePoint project link.
> Project: Online Learning Progress Tracker (SharePoint + Power BI): <GitHub link>
> Certification: <certificate link or attached>
> Thank you.
> <Name>, <Reg no>, VCET CSE

Resume filename: `4digitRegnum-name-VCET-CSE.pdf`
