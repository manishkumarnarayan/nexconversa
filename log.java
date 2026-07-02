import java.util.*;

public class log {
    private static String date(int year,int dateNo){
        int[] days = {31,28,31,30,31,30,31,31,30,31,30,31};

        String[] months = {
            "Jan","Feb","Mar","Apr","May","Jun",
            "Jul","Aug","Sep","Oct","Nov","Dec"
        };

        if ((year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)) {
            days[1] = 29;
        }

        int sum = 0;
        int i;

        for(i = 0; i < 12; i++) {

            if(dateNo <= sum + days[i]) {
                break;
            }

            sum += days[i];
        }

        int date = dateNo - sum;

        return date + " " + months[i] + " " + year;
    }

    public static void main(String[] args) {

        Scanner sc = new Scanner(System.in);

        System.out.print("Input year -> ");
        int year = sc.nextInt();

        System.out.print("Input initial day number -> ");
        int initialDays = sc.nextInt();

        System.out.print("Input final day number -> ");
        int finalDays = sc.nextInt();

        System.out.println("Initial date is " + date(year,initialDays));
        System.out.println("Final date is " + date(year,finalDays+initialDays));
    }
}