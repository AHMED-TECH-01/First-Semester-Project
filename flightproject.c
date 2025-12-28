#include <stdio.h>
#include <string.h>
#define MAX 100
struct Flight {
    int flightNo;
    char source[50];
    char destination[50];
    char date[20];
    int seats;
    float price;
};
struct Flight flights[MAX];
int count = 0;
void saveFlights() {
    FILE *fp = fopen("flights.txt", "w");
    if (fp == NULL) {
        printf("Unable to save file.\n");
        return;
    }
    for (int i = 0; i < count; i++) {
        fprintf(fp, "%d %s %s %s %d %.2f\n",
                flights[i].flightNo,
                flights[i].source,
                flights[i].destination,
                flights[i].date,
                flights[i].seats,
                flights[i].price);
    }

    fclose(fp);
}
void loadFlights() {
    FILE *fp = fopen("flights.txt", "r");
    if (fp == NULL) {
        return;
    }
    while (fscanf(fp, "%d %s %s %s %d %f",
                  &flights[count].flightNo,
                  flights[count].source,
                  flights[count].destination,
                  flights[count].date,
                  &flights[count].seats,
                  &flights[count].price) != EOF) {
        count++;
    }
    fclose(fp);
}
void addFlight() {
    if (count >= MAX) {
        printf("Flight list is full.\n");
        return;
    }

    printf("Enter Flight Number: ");
    scanf("%d", &flights[count].flightNo);

    printf("Enter Source: ");
    scanf("%s", flights[count].source);

    printf("Enter Destination: ");
    scanf("%s", flights[count].destination);

    printf("Enter Date (DD/MM/YYYY): ");
    scanf("%s", flights[count].date);

    printf("Enter Seats: ");
    scanf("%d", &flights[count].seats);

    printf("Enter Price: ");
    scanf("%f", &flights[count].price);
    count++;
    saveFlights(); 
    printf("Flight Added Successfully!\n");
}
void viewFlights() {
    if (count == 0) {
        printf("No flights available.\n");
        return;
    }

    printf("\nAll Flights:\n");
    for (int i = 0; i < count; i++) {
        printf("\nFlight Num: %d\n", flights[i].flightNo);
        printf("Source: %s\n", flights[i].source);
        printf("Destination: %s\n", flights[i].destination);
        printf("Date: %s\n", flights[i].date);
        printf("Seats: %d\n", flights[i].seats);
        printf("Price: %.2f\n", flights[i].price);
    }
}
void searchFlight() {
    int no;
    printf("Enter Flight Number to Search: ");
    scanf("%d", &no);

    for (int i = 0; i < count; i++) {
        if (flights[i].flightNo == no) {
            printf("\nFlight Found:\n");
            printf("Flight Number: %d\n", flights[i].flightNo);
            printf("Source: %s\n", flights[i].source);
            printf("Destination: %s\n", flights[i].destination);
            printf("Date: %s\n", flights[i].date);
            printf("Seats: %d\n", flights[i].seats);
            printf("Price: %.2f\n", flights[i].price);
            return;
        }
    }
    printf("Flight not found.\n");
}
void bookTicket() {
    int no, bookSeats;
    printf("Enter Flight Number to Book: ");
    scanf("%d", &no);

    for (int i = 0; i < count; i++) {
        if (flights[i].flightNo == no) {
            printf("How many seats you want to book? ");
            scanf("%d", &bookSeats);
            if (bookSeats <= flights[i].seats) {
                flights[i].seats -= bookSeats;
                saveFlights();
                printf("Booking successful! Remaining seats: %d\n", flights[i].seats);
            } else {
                printf("Not enough seats available.\n");
            }
            return;
        }
    }

    printf("Flight not found.\n");
}
int main() {
    int choice;
    loadFlights();
    while (1) {
        printf("\n--- Flight Management System ---\n");
        printf("1. Add Flight\n");
        printf("2. View Flights\n");
        printf("3. Search Flight\n");
        printf("4. Book Ticket\n");
        printf("5. Exit\n");
        printf("Enter your choice: ");
        scanf("%d", &choice);
        if (choice == 1) {
            addFlight();
        } else if (choice == 2) {
            viewFlights();
        } else if (choice == 3) {
            searchFlight();
        } else if (choice == 4) {
            bookTicket();
        } else if (choice == 5) {
            printf("Exiting program...\n");
            break;
        } else {
            printf("Invalid option Try again.\n");
        }
    }
    return 0;
}